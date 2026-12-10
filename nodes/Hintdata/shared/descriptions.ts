import {
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IDisplayOptions,
	type IExecuteData,
	type IExecuteSingleFunctions,
	type INodeExecutionData,
	type INodeProperties,
	type INodePropertyOptions,
	type PostReceiveAction,
	type PreSendAction,
} from 'n8n-workflow';

/** Shows a parameter only for the given resource and operations. */
export function showFor(resource: string, operations: string[]): IDisplayOptions {
	return { show: { resource: [resource], operation: operations } };
}

/** Every result of `suggestions` becomes its own item. Nothing found: no items. */
export const suggestionsToItems: PostReceiveAction = {
	type: 'rootProperty',
	properties: { property: 'suggestions' },
};

/** Standardization answers with `results`, one per sent record. */
export const resultsToItems: PostReceiveAction = {
	type: 'rootProperty',
	properties: { property: 'results' },
};

/** Returns the location as one item; an unknown or private IP (null location) yields no items. */
export async function locationToItem(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	return items.flatMap((item) => {
		const location = item.json.location;
		return location !== null && typeof location === 'object'
			? [{ json: location as IDataObject }]
			: [];
	});
}

/** Text of a mapped value; a missing or null value becomes an empty string, not the text "undefined" or "null". */
const asText = "($value === undefined || $value === null ? '' : String($value).trim())";

/** Sends the value as a string: the API reads a numeric query (an INN or phone from a spreadsheet) as empty. */
export const textValue = `={{ ${asText} }}`;

/** Sends a code as a string and restores the leading zero a spreadsheet drops (BIC 44525225 -> 044525225). */
export function codeValue(lengths: number[]): string {
	return `={{ typeof $value === 'number' ? ((code) => ${JSON.stringify(lengths)}.includes(code.length + 1) ? '0' + code : code)(String($value)) : ${asText} }}`;
}

/** Sends a code as a string, zero-padded to the code length of the selected dictionary (country 8 -> 008). */
export function fixedCodeValue(selector: string, lengths: Record<string, number>): string {
	return `={{ typeof $value === 'number' && /^\\d+$/.test(String($value)) && ${JSON.stringify(lengths)}[$parameter.${selector}] ? String($value).padStart(${JSON.stringify(lengths)}[$parameter.${selector}], '0') : ${asText} }}`;
}

/** Added to the description of every paid operation. */
export const paidBatchNote =
	'For large inputs set On Error to Continue and turn on Batching in Request Options: otherwise one request rejected by the API hides the results that were paid for.';

/** Why a value cannot go into a paid field. Text or a number is accepted; an object, an array or a boolean is not. */
function paidValueProblem(value: unknown): string | undefined {
	if (typeof value === 'number') {
		return Number.isFinite(value) ? undefined : 'must be text or a finite number';
	}
	if (typeof value === 'string') {
		return value.trim() === '' ? 'is empty' : undefined;
	}
	return value === undefined || value === null ? 'is empty' : 'must be text or a number';
}

interface BadRow {
	row: number;
	problem: string;
}

/** The first bad row of each node run. n8n hands one execute data object to all items of a run. */
const firstBadRows = new WeakMap<IExecuteData, BadRow | null>();

/** Checks every row the node will send, once per run; with Execute Once only the first row. */
function findFirstBadRow(context: IExecuteSingleFunctions, expression: string): BadRow | null {
	const run = context.getExecuteData();
	const known = firstBadRows.get(run);
	if (known !== undefined) {
		return known;
	}
	const input = run.data[NodeConnectionTypes.Main] ?? run.data[NodeConnectionTypes.AiTool];
	const inputRows = input?.[0]?.length ?? 0;
	const rows = run.node.executeOnce ? Math.min(inputRows, 1) : inputRows;
	let bad: BadRow | null = null;
	for (let row = 0; row < rows && !bad; row++) {
		let problem: string | undefined;
		try {
			problem = paidValueProblem(context.evaluateExpression(expression, row));
		} catch (error) {
			// n8n reaches this row only after it has started the requests of the rows before it.
			problem = `could not be read (${(error as Error).message})`;
		}
		bad = problem ? { row, problem } : null;
	}
	firstBadRows.set(run, bad);
	return bad;
}

/**
 * Checks all rows before the first paid request, so a bad row fails the run before anything is charged. With On Error:
 * Continue each row is checked on its own and a bad one becomes an error item.
 */
function paidPreflight(parameter: string, displayName: string): PreSendAction {
	return async function (this, requestOptions) {
		const node = this.getNode();
		const fail = (row: number, problem: string, outcome: string) =>
			new NodeOperationError(node, `Row ${row + 1}: ${displayName} ${problem}. ${outcome}`, {
				itemIndex: row,
			});
		const continues = this.continueOnFail();
		const stored = node.parameters[parameter];
		if (!continues && typeof stored === 'string' && stored.startsWith('=')) {
			const bad = findFirstBadRow(this, stored.slice(1));
			if (bad) {
				throw fail(bad.row, bad.problem, 'No request was sent.');
			}
		}
		const problem = paidValueProblem(this.getNodeParameter(parameter, ''));
		if (problem) {
			throw fail(
				this.getItemIndex(),
				problem,
				continues ? 'This row was not sent.' : 'No request was sent.',
			);
		}
		return requestOptions;
	};
}

/** Text or code the operation looks up, sent as `query`. */
export function queryField(
	resource: string,
	operation: string,
	props: Pick<INodeProperties, 'displayName' | 'description'> & { placeholder?: string },
	value: string = textValue,
): INodeProperties {
	return {
		...props,
		name: 'query',
		type: 'string',
		required: true,
		default: '',
		displayOptions: showFor(resource, [operation]),
		routing: { send: { type: 'body', property: 'query', value } },
	};
}

/** `query` of a paid lookup. */
export function paidQueryField(
	resource: string,
	operation: string,
	props: Pick<INodeProperties, 'displayName' | 'description'> & { placeholder?: string },
): INodeProperties {
	return {
		...queryField(resource, operation, props),
		routing: {
			send: {
				type: 'body',
				property: 'query',
				value: textValue,
				preSend: [paidPreflight('query', props.displayName)],
			},
		},
	};
}

/** Standardize record, sent as a one-element `items` array per input item. */
export function recordField(
	resource: string,
	operation: string,
	props: Pick<INodeProperties, 'displayName' | 'name' | 'description'> & { placeholder?: string },
): INodeProperties {
	return {
		...props,
		type: 'string',
		required: true,
		default: '',
		displayOptions: showFor(resource, [operation]),
		routing: {
			send: {
				type: 'body',
				property: 'items',
				value: `={{ [${asText}] }}`,
				preSend: [paidPreflight(props.name, props.displayName)],
			},
		},
	};
}

/**
 * Number of results, sent as `count`. Not named `limit`: n8n expects a limit to default to 50, while the API returns
 * at most 20 suggestions.
 */
export function countField(
	resource: string,
	operations: string[],
	maxValue: number,
): INodeProperties {
	return {
		displayName: 'Number of Results',
		name: 'count',
		type: 'number',
		typeOptions: { minValue: 1, maxValue },
		default: 10,
		description: 'Max number of results to return',
		displayOptions: showFor(resource, operations),
		routing: { send: { type: 'body', property: 'count' } },
	};
}

/** Parses a coordinate; blank is an error, not 0, so a half-filled row does not send the point (0, 0). */
export function toCoordinate(value: unknown, limit: number): number | { problem: string } {
	const blank =
		value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
	if (blank) {
		return { problem: 'is empty' };
	}
	const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
	return Number.isFinite(number) && Math.abs(number) <= limit
		? number
		: { problem: `must be a number from ${-limit} to ${limit}` };
}

/** Checks a coordinate before the request; the raw value is read because n8n turns a blank number into 0. */
function coordinatePreflight(name: string, displayName: string, limit: number): PreSendAction {
	return async function (this, requestOptions) {
		const stored = this.getNode().parameters[name];
		const value =
			typeof stored === 'string' && stored.startsWith('=')
				? this.evaluateExpression(stored.slice(1), this.getItemIndex())
				: (stored ?? 0);
		const coordinate = toCoordinate(value, limit);
		if (typeof coordinate !== 'number') {
			throw new NodeOperationError(this.getNode(), `${displayName} ${coordinate.problem}.`, {
				itemIndex: this.getItemIndex(),
			});
		}
		requestOptions.body = { ...(requestOptions.body as IDataObject), [name]: coordinate };
		return requestOptions;
	};
}

/** Latitude and longitude fields; with `send` they go into the request body, checked by coordinatePreflight. */
export function coordinateFields(
	extra: Partial<INodeProperties> = {},
	send = false,
): INodeProperties[] {
	const coordinate = (displayName: string, name: string, limit: number): INodeProperties => ({
		displayName,
		name,
		type: 'number',
		typeOptions: { minValue: -limit, maxValue: limit, numberPrecision: 6 },
		default: 0,
		validateType: 'number',
		...(send && {
			routing: {
				send: {
					type: 'body',
					property: name,
					preSend: [coordinatePreflight(name, displayName, limit)],
				},
			},
		}),
		...extra,
	});
	return [coordinate('Latitude', 'lat', 90), coordinate('Longitude', 'lon', 180)];
}

const fieldsOption: INodeProperties = {
	displayName: 'Fields',
	name: 'fields',
	type: 'string',
	default: '',
	placeholder: 'inn, name.short, address.value',
	description:
		'Comma-separated fields to keep in each result. Use a dot for nested fields. Leave empty to get all fields.',
	routing: {
		send: {
			type: 'body',
			property: 'fields',
			// An expression may return an array instead of a comma-separated string.
			value:
				'={{ (Array.isArray($value) ? $value : ' +
				asText +
				'.split(",")).map((field) => String(field).trim()).filter((field) => field) }}',
		},
	},
};

const omitNullOption: INodeProperties = {
	displayName: 'Omit Empty Fields',
	name: 'omitNull',
	type: 'boolean',
	default: false,
	description: 'Whether to remove fields with null values from the results',
	routing: { send: { type: 'body', property: 'omit_null' } },
};

export const addressFormatOption: INodeProperties = {
	displayName: 'Address Format',
	name: 'valueStyle',
	type: 'options',
	options: [
		{
			name: 'FIAS',
			value: 'fias',
			description: 'Type before the name, as in the FIAS register',
		},
		{
			name: 'Natural',
			value: 'natural',
			description: 'Type after the name, as people usually write it',
		},
	],
	default: 'natural',
	description: 'How the address is written in the value field',
	routing: { send: { type: 'body', property: 'value_style' } },
};

/** "Options" collection: the operation's own options plus output options, sorted by name; `fields: false` for routing. */
export function optionsCollection(
	resource: string,
	operations: string[],
	extra: INodeProperties[] = [],
	{ fields = true }: { fields?: boolean } = {},
): INodeProperties {
	const output = fields ? [fieldsOption, omitNullOption] : [omitNullOption];
	return {
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add option',
		default: {},
		displayOptions: showFor(resource, operations),
		options: [...extra, ...output].sort((a, b) => a.displayName.localeCompare(b.displayName)),
	};
}

/** Operation selector of a resource. */
export function operationField(
	resource: string,
	options: INodePropertyOptions[],
	defaultOperation: string,
): INodeProperties {
	return {
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: [resource] } },
		options,
		default: defaultOperation,
	};
}
