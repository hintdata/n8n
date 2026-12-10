import type { INodeProperties } from 'n8n-workflow';
import {
	operationField,
	optionsCollection,
	recordField,
	resultsToItems,
	paidBatchNote,
} from '../shared/descriptions';

const resource = 'birthdate';

export const birthdateDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Standardize',
				value: 'clean',
				action: 'Standardize a date of birth (paid)',
				description:
					'Turn a date of birth written in any form into a standard date. Charged per record from your balance. ' +
					paidBatchNote,
				routing: {
					request: { method: 'POST', url: '/v1/clean/birthdate' },
					output: { postReceive: [resultsToItems] },
				},
			},
		],
		'clean',
	),

	recordField(resource, 'clean', {
		displayName: 'Date of Birth',
		name: 'birthdate',
		description: 'Date of birth in any format',
		placeholder: '04.02.1985',
	}),

	optionsCollection(resource, ['clean']),
];
