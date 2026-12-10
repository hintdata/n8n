import type { INodeProperties } from 'n8n-workflow';
import {
	codeValue,
	countField,
	operationField,
	optionsCollection,
	queryField,
	suggestionsToItems,
} from '../shared/descriptions';

const resource = 'bank';

export const bankDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Get',
				value: 'get',
				action: 'Get a bank by BIC',
				description: 'Get a bank or its branch by BIC',
				routing: {
					request: { method: 'POST', url: '/v1/find/bank' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Search',
				value: 'suggest',
				action: 'Search banks',
				description: 'Search banks by name, BIC or SWIFT code',
				routing: {
					request: { method: 'POST', url: '/v1/suggest/bank' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
		],
		'get',
	),

	queryField(
		resource,
		'get',
		{
			displayName: 'BIC',
			description: 'Bank identification code, 9 digits',
			placeholder: '044525225',
		},
		codeValue([9]),
	),
	queryField(resource, 'suggest', {
		displayName: 'Search Text',
		description: 'Bank name, BIC or SWIFT code',
	}),
	countField(resource, ['suggest'], 20),

	optionsCollection(resource, ['get', 'suggest']),
];
