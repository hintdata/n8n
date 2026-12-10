import type { INodeProperties } from 'n8n-workflow';
import {
	codeValue,
	countField,
	operationField,
	optionsCollection,
	queryField,
	suggestionsToItems,
} from '../shared/descriptions';

// The API calls companies and sole proprietors "party".
const resource = 'company';

const branchTypeOption: INodeProperties = {
	displayName: 'Branch Type',
	name: 'branchType',
	type: 'options',
	options: [
		{ name: 'Branch', value: 'BRANCH', description: 'Branches and representative offices' },
		{ name: 'Head Office', value: 'MAIN' },
	],
	default: 'MAIN',
	routing: { send: { type: 'body', property: 'branch_type' } },
};

const statusOption: INodeProperties = {
	displayName: 'Status',
	name: 'status',
	type: 'multiOptions',
	options: [
		{ name: 'Active', value: 'ACTIVE' },
		{ name: 'Bankrupt', value: 'BANKRUPT' },
		{ name: 'Liquidated', value: 'LIQUIDATED' },
		{ name: 'Liquidating', value: 'LIQUIDATING' },
		{ name: 'Reorganizing', value: 'REORGANIZING' },
	],
	default: [],
	description: 'Only return companies in these states',
	routing: { send: { type: 'body', property: 'status' } },
};

const typeOption: INodeProperties = {
	displayName: 'Type',
	name: 'type',
	type: 'options',
	options: [
		{ name: 'Legal Entity', value: 'LEGAL' },
		{ name: 'Sole Proprietor', value: 'INDIVIDUAL' },
	],
	default: 'LEGAL',
	routing: { send: { type: 'body', property: 'type' } },
};

export const companyDescription: INodeProperties[] = [
	operationField(
		resource,
		[
			{
				name: 'Get',
				value: 'get',
				action: 'Get a company by INN or OGRN',
				description: 'Get a company or sole proprietor by INN or OGRN, with branches',
				routing: {
					request: { method: 'POST', url: '/v1/find/party' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Get Affiliated',
				value: 'affiliated',
				action: 'Get companies affiliated with an INN',
				description:
					'Get companies and sole proprietors where a person or a company with this INN is a founder or a manager. Needs the Business or Corporate plan.',
				routing: {
					request: { method: 'POST', url: '/v1/find/party-affiliated' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Get by Email',
				value: 'byEmail',
				action: 'Get companies by email',
				description:
					'Get companies that list this email address in their registration data. Needs the Business or Corporate plan.',
				routing: {
					request: { method: 'POST', url: '/v1/find/party-by-email' },
					output: { postReceive: [suggestionsToItems] },
				},
			},
			{
				name: 'Search',
				value: 'suggest',
				action: 'Search companies',
				description: "Search companies by name, INN, OGRN, address or a person's full name",
				routing: {
					request: { method: 'POST', url: '/v1/suggest/party' },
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
			displayName: 'INN or OGRN',
			description: 'INN or OGRN. To pick a branch, add its KPP after a slash: INN/KPP.',
			placeholder: '7707083893',
		},
		codeValue([10, 12]),
	),
	queryField(resource, 'suggest', {
		displayName: 'Search Text',
		description: "Name, INN, OGRN, address or a person's full name",
	}),
	queryField(
		resource,
		'affiliated',
		{
			displayName: 'INN',
			description: 'INN of a founder or a manager: a person (12 digits) or a company (10 digits)',
			placeholder: '7707083893',
		},
		codeValue([10, 12]),
	),
	queryField(resource, 'byEmail', {
		displayName: 'Email',
		description: 'Email address of the company',
		placeholder: 'info@example.com',
	}),
	countField(resource, ['get', 'affiliated', 'byEmail'], 300),
	countField(resource, ['suggest'], 20),

	optionsCollection(
		resource,
		['get'],
		[
			branchTypeOption,
			{
				displayName: 'KPP',
				name: 'kpp',
				type: 'string',
				default: '',
				description: 'KPP of the branch. Takes priority over a KPP in the INN field.',
				routing: { send: { type: 'body', property: 'kpp', value: codeValue([9]) } },
			},
			statusOption,
			typeOption,
		],
	),
	optionsCollection(resource, ['suggest'], [branchTypeOption, statusOption, typeOption]),
	optionsCollection(
		resource,
		['affiliated'],
		[
			{
				displayName: 'Role',
				name: 'scope',
				type: 'multiOptions',
				options: [
					{ name: 'Founder', value: 'FOUNDERS' },
					{ name: 'Manager', value: 'MANAGERS' },
				],
				default: [],
				description: 'Which links to look for. Leave empty for both.',
				routing: { send: { type: 'body', property: 'scope' } },
			},
		],
	),
	optionsCollection(resource, ['byEmail']),
];
