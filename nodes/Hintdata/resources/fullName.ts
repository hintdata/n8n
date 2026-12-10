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

// The API calls a person's full name "fio": surname, first name and patronymic.
const resource = 'fullName';

export const fullNameDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Autocomplete',
				value: 'suggest',
				action: 'Autocomplete a full name',
				description: 'Get full name suggestions for partial or misspelled text',
				routing: {
					request: { method: 'POST', url: '/v1/suggest/fio' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Standardize',
				value: 'clean',
				action: 'Standardize a full name (paid)',
				description:
					'Split a full name into surname, first name and patronymic, detect gender and add declensions. Charged per record from your balance. ' +
					paidBatchNote,
				routing: {
					request: { method: 'POST', url: '/v1/clean/fio' },
					output: { postReceive: [resultsToItems] },
				},
			},
		],
		'suggest',
	),

	queryField(resource, 'suggest', {
		displayName: 'Full Name',
		description: 'Full name or its beginning, in any order of parts',
	}),
	recordField(resource, 'clean', {
		displayName: 'Full Name',
		name: 'fullName',
		description: 'Full name to standardize',
	}),
	countField(resource, ['suggest'], 20),

	optionsCollection(
		resource,
		['suggest'],
		[
			{
				displayName: 'Gender',
				name: 'gender',
				type: 'options',
				options: [
					{ name: 'Female', value: 'FEMALE' },
					{ name: 'Male', value: 'MALE' },
				],
				default: 'FEMALE',
				description: 'Only suggest names of this gender',
				routing: { send: { type: 'body', property: 'gender' } },
			},
			{
				displayName: 'Include Declensions',
				name: 'declensions',
				type: 'boolean',
				default: false,
				description:
					'Whether to add the name in all six Russian grammatical cases. Ignored when Name Parts is set.',
				routing: { send: { type: 'body', property: 'declensions' } },
			},
			{
				displayName: 'Name Parts',
				name: 'parts',
				type: 'multiOptions',
				options: [
					{ name: 'First Name', value: 'NAME' },
					{ name: 'Patronymic', value: 'PATRONYMIC' },
					{ name: 'Surname', value: 'SURNAME' },
				],
				default: [],
				description: 'Only suggest these parts of the name, for example first names alone',
				routing: { send: { type: 'body', property: 'parts' } },
			},
		],
	),
	optionsCollection(resource, ['clean']),
];
