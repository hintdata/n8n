import type { INodeProperties } from 'n8n-workflow';
import {
	operationField,
	optionsCollection,
	queryField,
	suggestionsToItems,
	textValue,
} from '../shared/descriptions';

const resource = 'phone';

export const phoneDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Check',
				value: 'check',
				action: 'Check a phone number',
				description:
					'Get the type, region and time zone of a phone number. The operator and porting data need the Business or Corporate plan.',
				routing: {
					request: { method: 'POST', url: '/v1/find/phone' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
		],
		'check',
	),

	queryField(resource, 'check', {
		displayName: 'Phone Number',
		description: 'Phone number in any format',
		placeholder: '+7 912 345-67-89',
	}),

	optionsCollection(
		resource,
		['check'],
		[
			{
				displayName: 'Output Format',
				name: 'mask',
				type: 'string',
				default: '',
				placeholder: '+7 (XXX) XXX-XX-XX',
				description:
					'How to write the phone field: e164, intl, national, intl_sp, dash, spaces, plain, plain8 or your own template with X for digits. Leave empty for the default format.',
				routing: { send: { type: 'body', property: 'mask', value: textValue } },
			},
		],
	),
];
