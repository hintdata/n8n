import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { accountDescription } from './resources/account';
import { addressDescription } from './resources/address';
import { bankDescription } from './resources/bank';
import { birthdateDescription } from './resources/birthdate';
import { cadastreDescription } from './resources/cadastre';
import { companyDescription } from './resources/company';
import { emailDescription } from './resources/email';
import { fullNameDescription } from './resources/fullName';
import { phoneDescription } from './resources/phone';
import { referenceDescription } from './resources/reference';
import { routeDescription } from './resources/route';

export class Hintdata implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Hintdata',
		name: 'hintdata',
		// The blue tile reads on both themes, so one file serves both.
		icon: { light: 'file:../../icons/hintdata.svg', dark: 'file:../../icons/hintdata.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Russian addresses (FIAS), companies by INN, banks, phones, names, emails, real estate, reference data and road routes from hintdata.ru',
		defaults: {
			name: 'Hintdata',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'hintdataApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: 'https://api.hintdata.ru',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Account', value: 'account' },
					{ name: 'Address', value: 'address' },
					{ name: 'Bank', value: 'bank' },
					{
						name: 'Cadastre',
						value: 'cadastre',
						description: 'Real estate by cadastral number',
					},
					{ name: 'Company', value: 'company' },
					{ name: 'Date of Birth', value: 'birthdate' },
					{ name: 'Email', value: 'email' },
					{ name: 'Full Name', value: 'fullName' },
					{ name: 'Phone', value: 'phone' },
					{
						name: 'Reference Data',
						value: 'reference',
						description: 'OKVED, OKTMO, countries, currencies, tax offices and other dictionaries',
					},
					{ name: 'Route', value: 'route' },
				],
				default: 'address',
			},
			...accountDescription,
			...addressDescription,
			...bankDescription,
			...birthdateDescription,
			...cadastreDescription,
			...companyDescription,
			...emailDescription,
			...fullNameDescription,
			...phoneDescription,
			...referenceDescription,
			...routeDescription,
		],
	};
}
