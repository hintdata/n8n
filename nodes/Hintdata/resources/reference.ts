import {
	NodeOperationError,
	type IExecuteSingleFunctions,
	type IHttpRequestOptions,
	type INodeProperties,
	type INodePropertyOptions,
} from 'n8n-workflow';
import {
	countField,
	fixedCodeValue,
	operationField,
	optionsCollection,
	queryField,
	showFor,
	suggestionsToItems,
} from '../shared/descriptions';

const resource = 'reference';

// Dictionary names are the last segment of /v1/suggest/{dictionary} and /v1/find/{dictionary}.
const dictionaries: INodePropertyOptions[] = [
	{ name: 'Car Brand', value: 'car_brand' },
	{ name: 'Car Model', value: 'car_model' },
	{ name: 'Country (OKSM)', value: 'country' },
	{ name: 'Court', value: 'court' },
	{ name: 'Currency (OKV)', value: 'currency' },
	{ name: 'Customs Office', value: 'customs' },
	{ name: 'Medical Position', value: 'medical_position' },
	{ name: 'Metro Station', value: 'metro' },
	{ name: 'MKTU Trademark Class', value: 'mktu' },
	{ name: 'OKPD2 Product', value: 'okpd2' },
	{ name: 'OKPDTR Position', value: 'okpdtr_position' },
	{ name: 'OKPDTR Profession', value: 'okpdtr_profession' },
	{ name: 'OKTMO Municipality', value: 'oktmo' },
	{ name: 'OKVED Activity', value: 'okved' },
	{ name: 'Passport Office (FMS)', value: 'fms_unit' },
	{ name: 'Postal Office', value: 'postal_office' },
	{ name: 'Tax Office (FNS)', value: 'fns_unit' },
];

// Fixed code length per dictionary: numeric codes are zero-padded. Others (OKVED 01.11) are sent as is.
const codeLengths = { country: 3, currency: 3, fns_unit: 4, oktmo: 8 };

// Metro stations have no codes: Get fails with a clear error instead of a 404.
const notFindable: Record<string, string> = { metro: 'Metro Station' };

async function rejectNotFindable(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const dictionary = this.getNodeParameter('dictionary') as string;
	if (dictionary in notFindable) {
		throw new NodeOperationError(
			this.getNode(),
			`${notFindable[dictionary]} has no codes to get. Use the Search operation.`,
		);
	}
	return requestOptions;
}

export const referenceDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Get',
				value: 'get',
				action: 'Get a reference entry by code',
				description: 'Get an entry of a reference dictionary by its code',
				routing: {
					request: { method: 'POST', url: '=/v1/find/{{$parameter["dictionary"]}}' },
					send: { preSend: [rejectNotFindable] },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Search',
				value: 'suggest',
				action: 'Search a reference dictionary',
				description: 'Search a reference dictionary by name or code',
				routing: {
					request: { method: 'POST', url: '=/v1/suggest/{{$parameter["dictionary"]}}' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
		],
		'suggest',
	),

	{
		displayName: 'Dictionary',
		name: 'dictionary',
		type: 'options',
		noDataExpression: true,
		required: true,
		options: dictionaries,
		default: 'okved',
		displayOptions: showFor(resource, ['get', 'suggest']),
	},
	queryField(
		resource,
		'get',
		{
			displayName: 'Code',
			description: 'Code of the entry, for example an OKVED code, a country code or a postal code',
			placeholder: '62.01',
		},
		fixedCodeValue('dictionary', codeLengths),
	),
	queryField(resource, 'suggest', {
		displayName: 'Search Text',
		description: 'Name or code of the entry, even partial',
	}),
	countField(resource, ['suggest'], 20),

	optionsCollection(resource, ['get', 'suggest']),
];
