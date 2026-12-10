import type { INodeProperties } from 'n8n-workflow';
import {
	addressFormatOption,
	coordinateFields,
	countField,
	locationToItem,
	operationField,
	optionsCollection,
	queryField,
	recordField,
	resultsToItems,
	showFor,
	suggestionsToItems,
	textValue,
	paidBatchNote,
} from '../shared/descriptions';

const resource = 'address';

export const addressDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Autocomplete',
				value: 'suggest',
				action: 'Autocomplete an address',
				description: 'Get address suggestions for a partial or misspelled address',
				routing: {
					request: { method: 'POST', url: '/v1/suggest/address' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get an address by FIAS ID',
				description: 'Get an address by FIAS ID, KLADR code or cadastral number',
				routing: {
					request: { method: 'POST', url: '/v1/find/address' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Get by Coordinates',
				value: 'geolocate',
				action: 'Get addresses near coordinates',
				description: 'Get the nearest addresses to a point',
				routing: {
					request: { method: 'POST', url: '/v1/geolocate/address' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Get by IP',
				value: 'iplocate',
				action: 'Get the city of an IP address',
				description: 'Get the city of an IPv4 or IPv6 address',
				routing: {
					request: { method: 'POST', url: '/v1/iplocate/address' },
					output: { postReceive: [locationToItem] },
				},
			},
			{
				name: 'Standardize',
				value: 'clean',
				action: 'Standardize an address (paid)',
				description:
					'Turn a free-form address into a standard one with FIAS codes, postal code and coordinates. Charged per record from your balance. ' +
					paidBatchNote,
				routing: {
					request: { method: 'POST', url: '/v1/clean/address' },
					output: { postReceive: [resultsToItems] },
				},
			},
		],
		'suggest',
	),

	queryField(resource, 'suggest', {
		displayName: 'Address',
		description: 'Address text, even partial or with typos',
	}),
	queryField(resource, 'get', {
		displayName: 'ID',
		description: 'FIAS ID, KLADR code or cadastral number',
		placeholder: '0c5b2444-70a0-4932-980c-b4dc0d3f02b5',
	}),
	recordField(resource, 'clean', {
		displayName: 'Address',
		name: 'address',
		description: 'Address to standardize',
	}),
	...coordinateFields({ required: true, displayOptions: showFor(resource, ['geolocate']) }, true),
	{
		displayName: 'IP Address',
		name: 'ip',
		type: 'string',
		required: true,
		default: '',
		placeholder: '77.88.8.8',
		displayOptions: showFor(resource, ['iplocate']),
		routing: { send: { type: 'body', property: 'ip', value: textValue } },
	},
	countField(resource, ['suggest', 'geolocate'], 20),

	optionsCollection(resource, ['suggest', 'get', 'iplocate'], [addressFormatOption]),
	optionsCollection(
		resource,
		['geolocate'],
		[
			addressFormatOption,
			{
				displayName: 'Radius (Meters)',
				name: 'radiusMeters',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 1000 },
				default: 100,
				description: 'Search radius around the point',
				routing: { send: { type: 'body', property: 'radius_meters' } },
			},
		],
	),
	optionsCollection(resource, ['clean']),
];
