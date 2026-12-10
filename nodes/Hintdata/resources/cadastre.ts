import type { INodeProperties } from 'n8n-workflow';
import {
	countField,
	operationField,
	optionsCollection,
	paidQueryField,
	suggestionsToItems,
	paidBatchNote,
} from '../shared/descriptions';

// Real estate objects from the Russian cadastre: land plots, buildings, premises.
const resource = 'cadastre';

export const cadastreDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Get',
				value: 'get',
				action: 'Get a property by cadastral number (paid)',
				description:
					'Get a land plot, building or premises by its cadastral number. Charged from your balance. ' +
					paidBatchNote,
				routing: {
					request: { method: 'POST', url: '/v1/find/cadastre' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Search',
				value: 'suggest',
				action: 'Search properties by cadastral number (paid)',
				description:
					'Search properties by a full or partial cadastral number or a cadastral quarter. Charged from your balance. ' +
					paidBatchNote,
				routing: {
					request: { method: 'POST', url: '/v1/suggest/cadastre' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
		],
		'get',
	),

	paidQueryField(resource, 'get', {
		displayName: 'Cadastral Number',
		description: 'Full cadastral number',
		placeholder: '77:06:0008006:1031',
	}),
	paidQueryField(resource, 'suggest', {
		displayName: 'Cadastral Number',
		description:
			'Full cadastral number, its beginning or a cadastral quarter such as 77:01:0001005',
		placeholder: '77:01:0001005',
	}),
	countField(resource, ['suggest'], 20),

	optionsCollection(resource, ['get', 'suggest']),
];
