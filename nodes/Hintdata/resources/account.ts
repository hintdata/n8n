import type { INodeProperties } from 'n8n-workflow';
import { operationField } from '../shared/descriptions';

const resource = 'account';

export const accountDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Get',
				value: 'get',
				action: 'Get the account limits and balance',
				description: 'Get the limits of the API key and the account balance. Free.',
				routing: {
					request: { method: 'GET', url: '/v1/account' },
				},
			},
		],
		'get',
	),
];
