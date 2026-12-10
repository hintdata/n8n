import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class HintdataApi implements ICredentialType {
	name = 'hintdataApi';

	displayName = 'Hintdata API';

	icon: Icon = { light: 'file:../icons/hintdata.svg', dark: 'file:../icons/hintdata.svg' };

	documentationUrl = 'https://github.com/hintdata/n8n#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'sk_...',
			description:
				'Secret key from the API keys section of your hintdata.ru account. It starts with sk_. Public keys (pk_) are for browser widgets and fail the credential test.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Token {{$credentials.apiKey.trim()}}',
			},
		},
	};

	// Free call: returns the key limits and the account balance.
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.hintdata.ru',
			url: '/v1/account',
			method: 'GET',
		},
	};
}
