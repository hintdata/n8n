import type { INodeProperties } from 'n8n-workflow';
import {
	countField,
	operationField,
	optionsCollection,
	queryField,
	recordField,
	resultsToItems,
	suggestionsToItems,
	paidBatchNote,
} from '../shared/descriptions';

const resource = 'email';

export const emailDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Autocomplete',
				value: 'suggest',
				action: 'Autocomplete an email',
				description: 'Complete the domain of a partially typed email address',
				routing: {
					request: { method: 'POST', url: '/v1/suggest/email' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Standardize',
				value: 'clean',
				action: 'Standardize an email (paid)',
				description:
					'Check the syntax of an email address, fix common typos and detect disposable and role addresses. Charged per record from your balance. ' +
					paidBatchNote,
				routing: {
					request: { method: 'POST', url: '/v1/clean/email' },
					output: { postReceive: [resultsToItems] },
				},
			},
		],
		'suggest',
	),

	queryField(resource, 'suggest', {
		displayName: 'Email',
		description: 'Email address or its beginning',
		placeholder: 'name@example.com',
	}),
	recordField(resource, 'clean', {
		displayName: 'Email',
		name: 'email',
		description: 'Email address to standardize',
		placeholder: 'name@example.com',
	}),
	countField(resource, ['suggest'], 20),

	optionsCollection(resource, ['suggest']),
	optionsCollection(
		resource,
		['clean'],
		[
			{
				displayName: 'Check Mail Server',
				name: 'checkMx',
				type: 'boolean',
				default: false,
				description:
					'Whether to check that the domain has a mail server (MX record). Takes longer.',
				routing: { send: { type: 'body', property: 'check_mx' } },
			},
		],
	),
];
