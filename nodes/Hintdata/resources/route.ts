import {
	NodeOperationError,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IHttpRequestOptions,
	type INodeProperties,
	type PreSendAction,
} from 'n8n-workflow';
import {
	coordinateFields,
	operationField,
	optionsCollection,
	showFor,
	toCoordinate,
} from '../shared/descriptions';

const resource = 'route';

type PointValues = {
	type: 'address' | 'coordinates' | 'fias_id';
	address?: string;
	fiasId?: string;
	lat?: number;
	lon?: number;
	id?: string;
};

/** The points of a collection parameter as saved in the node. */
type StoredPoints = { point?: object[] } | undefined;

/** Point as the API takes it: address text, FIAS ID or coordinates, plus an optional label. */
type ApiPoint = {
	address?: unknown;
	fias_id?: unknown;
	lat?: unknown;
	lon?: unknown;
	id?: unknown;
};

const text = (value: unknown): string =>
	typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';

/** A coordinate left blank in a point, as opposed to one that is filled in. */
const blank = (value: unknown): boolean =>
	value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

/**
 * Validates a point and returns it in the API form; the error names the point. A point with coordinates needs both;
 * (0, 0) counts as unset.
 */
function toApiPoint(point: ApiPoint, problem: (message: string) => Error): IDataObject {
	const label = text(point.id);
	const id = label ? { id: label } : {};
	if (!blank(point.lat) || !blank(point.lon)) {
		const lat = toCoordinate(point.lat, 90);
		const lon = toCoordinate(point.lon, 180);
		if (typeof lat !== 'number') {
			throw problem(`latitude ${lat.problem}`);
		}
		if (typeof lon !== 'number') {
			throw problem(`longitude ${lon.problem}`);
		}
		if (lat === 0 && lon === 0) {
			throw problem('set the latitude and longitude');
		}
		return { lat, lon, ...id };
	}
	const fiasId = text(point.fias_id);
	if (fiasId) {
		return { fias_id: fiasId, ...id };
	}
	const address = text(point.address);
	if (address) {
		return { address, ...id };
	}
	throw problem('set an address, a FIAS ID or coordinates');
}

/** A coordinate absent from `stored` is an untouched default (0); an expression that gives nothing is blank. */
function fromFields(point: PointValues, stored: object = {}): ApiPoint {
	const coordinate = (key: 'lat' | 'lon') => (key in stored ? point[key] : (point[key] ?? 0));
	switch (point.type) {
		case 'coordinates':
			return { lat: coordinate('lat'), lon: coordinate('lon'), id: point.id };
		case 'fias_id':
			return { fias_id: point.fiasId, id: point.id };
		default:
			return { address: point.address, id: point.id };
	}
}

/** JSON input: an array of points in the API form, or of plain address strings. */
function fromJson(value: unknown, invalid: (message: string) => Error): ApiPoint[] {
	let parsed = value;
	if (typeof value === 'string') {
		if (value.trim() === '') {
			return [];
		}
		try {
			parsed = JSON.parse(value);
		} catch {
			throw invalid('is not valid JSON');
		}
	}
	if (!Array.isArray(parsed)) {
		throw invalid('must be an array of points');
	}
	return parsed.map((point: unknown) => {
		if (typeof point === 'string') {
			return { address: point };
		}
		if (point === null || typeof point !== 'object' || Array.isArray(point)) {
			return {};
		}
		return point as ApiPoint;
	});
}

/** Sends points from the fields or the JSON parameter; an empty optional list is omitted. */
function sendPoints(
	parameter: string,
	label: string,
	{ min, max }: { min: number; max: number },
): PreSendAction {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const fail = (message: string) =>
			new NodeOperationError(this.getNode(), `${label}: ${message}`);
		const input =
			this.getNodeParameter('pointsInput', 'fields') === 'json'
				? fromJson(this.getNodeParameter(`${parameter}Json`, ''), (message) =>
						fail(`JSON ${message}`),
					)
				: ((this.getNodeParameter(parameter, {}) as { point?: PointValues[] }).point ?? []).map(
						(point, index) =>
							fromFields(
								point,
								(this.getNode().parameters[parameter] as StoredPoints)?.point?.[index],
							),
					);
		if (input.length < min || input.length > max) {
			throw fail(`expected ${Math.max(min, 1)} to ${max} points, got ${input.length}`);
		}
		const points = input.map((point, index) =>
			toApiPoint(point, (message) => fail(`point ${index + 1}: ${message}`)),
		);
		if (points.length > 0) {
			requestOptions.body = { ...(requestOptions.body as IDataObject), [parameter]: points };
		}
		return requestOptions;
	};
}

/** Alternative routes and the optimized order exclude each other; the API would reject the pair with a bare code. */
async function checkRouteOptions(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const options = this.getNodeParameter('options', {}) as {
		variants?: string[];
		optimize?: boolean;
	};
	if (options.optimize === true && (options.variants ?? []).length > 0) {
		throw new NodeOperationError(
			this.getNode(),
			'Alternative Routes and Optimize Order cannot be used together. Remove one of them.',
		);
	}
	return requestOptions;
}

function pointsField(
	name: string,
	props: Pick<INodeProperties, 'displayName' | 'description' | 'required'>,
	operation: string,
): INodeProperties {
	return {
		...props,
		name,
		type: 'fixedCollection',
		typeOptions: { multipleValues: true, sortable: true },
		placeholder: 'Add point',
		default: {},
		displayOptions: {
			show: { resource: [resource], operation: [operation], pointsInput: ['fields'] },
		},
		options: [
			{
				name: 'point',
				displayName: 'Point',
				values: [
					{
						displayName: 'Address',
						name: 'address',
						type: 'string',
						default: '',
						description: 'Address text, even with typos',
						displayOptions: { show: { type: ['address'] } },
					},
					{
						displayName: 'FIAS ID',
						name: 'fiasId',
						type: 'string',
						default: '',
						description: 'FIAS ID of a building or a place',
						displayOptions: { show: { type: ['fias_id'] } },
					},
					...coordinateFields({ displayOptions: { show: { type: ['coordinates'] } } }),
					{
						displayName: 'Point ID',
						name: 'id',
						type: 'string',
						default: '',
						description: 'Your own label for the point. The response returns it as is.',
					},
					{
						displayName: 'Point Type',
						name: 'type',
						type: 'options',
						options: [
							{ name: 'Address', value: 'address' },
							{ name: 'Coordinates', value: 'coordinates' },
							{ name: 'FIAS ID', value: 'fias_id' },
						],
						default: 'address',
					},
				],
			},
		],
	};
}

function pointsJsonField(
	name: string,
	props: Pick<INodeProperties, 'displayName' | 'description' | 'required'>,
	operation: string,
): INodeProperties {
	return {
		...props,
		name: `${name}Json`,
		type: 'json',
		default: '[]',
		description: `${props.description}. An array of points: {"address": "..."}, {"fias_id": "..."} or {"lat": 55.75, "lon": 37.62}, each with an optional "id". A plain string is an address.`,
		displayOptions: {
			show: { resource: [resource], operation: [operation], pointsInput: ['json'] },
		},
	};
}

const avoidOption: INodeProperties = {
	displayName: 'Avoid',
	name: 'avoid',
	type: 'options',
	options: [
		{ name: 'Ferries', value: 'ferry', description: 'Only for routes inside Russia' },
		{ name: 'Motorways', value: 'motorway' },
		{ name: 'Toll Roads', value: 'toll' },
	],
	default: 'toll',
	description: 'Road class to avoid',
	routing: { send: { type: 'body', property: 'avoid', value: '={{ [$value] }}' } },
};

const stayInRussiaOption: INodeProperties = {
	displayName: 'Stay in Russia',
	name: 'stayInRussia',
	type: 'boolean',
	default: true,
	description:
		'Whether the route must stay inside Russia and not cross the border. Turn off to allow border crossings.',
	routing: { send: { type: 'body', property: 'stay_in_russia' } },
};

export const routeDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Build Route',
				value: 'build',
				action: 'Build a road route (route quota)',
				description:
					'Build a road route through 2 to 25 points in Russia and nearby countries, with distance and travel time',
				routing: {
					request: { method: 'POST', url: '/v1/route' },
					send: {
						preSend: [checkRouteOptions, sendPoints('points', 'Points', { min: 2, max: 25 })],
					},
				},
			},
			{
				name: 'Get Distance Matrix',
				value: 'matrix',
				action: 'Get a distance matrix (route quota)',
				description:
					'Get road distances and travel times between every source and every destination, up to 100 of each',
				routing: {
					request: { method: 'POST', url: '/v1/route/matrix' },
					send: {
						preSend: [
							sendPoints('sources', 'Sources', { min: 1, max: 100 }),
							sendPoints('destinations', 'Destinations', { min: 0, max: 100 }),
						],
					},
				},
			},
		],
		'build',
	),

	{
		displayName: 'Points Input',
		name: 'pointsInput',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Using Fields Below', value: 'fields' },
			{
				name: 'Using JSON',
				value: 'json',
				description: 'Pass a list of points from an expression, for example from the input data',
			},
		],
		default: 'fields',
		displayOptions: showFor(resource, ['build', 'matrix']),
	},
	pointsField(
		'points',
		{ displayName: 'Points', description: 'Points in the order of travel', required: true },
		'build',
	),
	pointsJsonField(
		'points',
		{ displayName: 'Points', description: 'Points in the order of travel', required: true },
		'build',
	),
	pointsField(
		'sources',
		{ displayName: 'Sources', description: 'Rows of the matrix', required: true },
		'matrix',
	),
	pointsJsonField(
		'sources',
		{ displayName: 'Sources', description: 'Rows of the matrix', required: true },
		'matrix',
	),
	pointsField(
		'destinations',
		{
			displayName: 'Destinations',
			description: 'Columns of the matrix. Leave empty to use the sources.',
		},
		'matrix',
	),
	pointsJsonField(
		'destinations',
		{
			displayName: 'Destinations',
			description: 'Columns of the matrix. Leave empty to use the sources',
		},
		'matrix',
	),

	optionsCollection(
		resource,
		['build'],
		[
			avoidOption,
			{
				displayName: 'Alternative Routes',
				name: 'variants',
				type: 'multiOptions',
				options: [
					{ name: 'Fastest', value: 'fastest', description: 'Fastest route, borders allowed' },
					{ name: 'No Ferries', value: 'no_ferry' },
					{ name: 'No Motorways', value: 'no_motorway' },
					{ name: 'No Toll Roads', value: 'no_toll' },
					{ name: 'Russia Only', value: 'russia_only' },
				],
				default: [],
				description:
					'Extra routes to build. Each one counts as one more route request, and only routes that differ from the main one are returned. Not compatible with Optimize Order.',
				routing: { send: { type: 'body', property: 'variants' } },
			},
			{
				displayName: 'Line',
				name: 'geometry',
				type: 'options',
				options: [
					{ name: 'Full', value: 'full' },
					{ name: 'None', value: 'none' },
					{ name: 'Simplified', value: 'simplified' },
				],
				default: 'none',
				description: 'Which route line to return',
				routing: { send: { type: 'body', property: 'geometry' } },
			},
			{
				displayName: 'Line Format',
				name: 'geometryFormat',
				type: 'options',
				options: [
					{ name: 'GeoJSON', value: 'geojson', description: 'Array of [lon, lat] pairs' },
					{
						name: 'Polyline',
						value: 'polyline',
						description: 'Google encoded polyline, precision 5',
					},
				],
				default: 'geojson',
				// No displayOptions: a rule on the sibling Line option would drop this value from the request.
				description: 'How the route line is encoded. Has no effect when Line is None.',
				routing: { send: { type: 'body', property: 'geometry_format' } },
			},
			{
				displayName: 'Optimize Order',
				name: 'optimize',
				type: 'boolean',
				default: false,
				description:
					'Whether to reorder the intermediate points into the fastest order. The first and last points stay in place. Needs 3 or more points and costs as much as a matrix of these points.',
				routing: { send: { type: 'body', property: 'optimize' } },
			},
			stayInRussiaOption,
		],
		{ fields: false },
	),
	optionsCollection(resource, ['matrix'], [avoidOption, stayInRussiaOption], { fields: false }),
];
