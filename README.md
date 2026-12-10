# n8n-nodes-hintdata

This is an n8n community node for [hintdata.ru](https://hintdata.ru), an API for Russian business data. Use it to
autocomplete and standardize Russian addresses (FIAS), look up companies and sole proprietors by INN or OGRN, find
banks by BIC, check phone numbers, standardize full names, emails and dates of birth, look up real estate by cadastral
number, search reference dictionaries (OKVED, OKTMO, countries, currencies, tax offices and more) and build road
routes and distance matrices.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation
platform.

- [Installation](#installation)
- [Credentials](#credentials)
- [Operations](#operations)
- [Usage notes](#usage-notes)
- [Compatibility](#compatibility)
- [Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community
nodes documentation. In short: open **Settings → Community Nodes**, select **Install** and enter
`n8n-nodes-hintdata`.

## Credentials

The node needs a secret API key.

1. Sign up at [hintdata.ru](https://hintdata.ru).
2. Open **API keys** in your account and create a key. Secret keys start with `sk_`.
3. In n8n, create a **Hintdata API** credential and paste the key.

n8n checks the key with a free request that reads the key limits and the account balance. Public keys (`pk_`) are meant
for browser widgets and fail this check. Use a secret key.

## Operations

| Resource | Operation | What it does |
|---|---|---|
| Account | Get | Returns the key limits and the account balance. Free |
| Address | Autocomplete | Suggests addresses for partial or misspelled text |
| Address | Get | Finds an address by FIAS ID, KLADR code or cadastral number |
| Address | Get by Coordinates | Returns the nearest addresses to a point |
| Address | Get by IP | Returns the city of an IPv4 or IPv6 address |
| Address | Standardize | Turns a free-form address into a standard one with FIAS codes, postal code and coordinates. **Paid** |
| Bank | Get | Finds a bank or its branch by BIC |
| Bank | Search | Searches banks by name, BIC or SWIFT code |
| Cadastre | Get | Finds a land plot, building or premises by cadastral number. **Paid** |
| Cadastre | Search | Searches properties by a full or partial cadastral number or a cadastral quarter. **Paid** |
| Company | Get | Finds a company or sole proprietor by INN or OGRN, including branches |
| Company | Get Affiliated | Finds companies where a person or a company with this INN is a founder or a manager. Business or Corporate plan |
| Company | Get by Email | Finds companies by their email address. Business or Corporate plan |
| Company | Search | Searches companies by name, INN, OGRN, address or a person's full name |
| Date of Birth | Standardize | Turns a date of birth written in any form into a standard date. **Paid** |
| Email | Autocomplete | Completes the domain of a partially typed email address |
| Email | Standardize | Checks the syntax, fixes common typos, detects disposable and role addresses. **Paid** |
| Full Name | Autocomplete | Suggests full names, first names, surnames or patronymics, with optional gender and declensions |
| Full Name | Standardize | Splits a full name into parts, detects gender and adds declensions. **Paid** |
| Phone | Check | Returns the type, region and time zone of a phone number. The operator and porting data need the Business or Corporate plan |
| Reference Data | Get | Finds a dictionary entry by code, for example OKVED 62.01, country 643 or postal code 101000 |
| Reference Data | Search | Searches one of 17 dictionaries by name or code |
| Route | Build Route | Builds a road route through 2 to 25 points with distance and travel time, optionally with alternatives or an optimized order. **Route quota** |
| Route | Get Distance Matrix | Returns road distances and travel times between up to 100 sources and 100 destinations. **Route quota** |

Every operation except Account has **Options**. Most of them include:

- **Fields**: keep only the listed fields in each result, for example `inn, name.short, address.value`. Use a dot for
  nested fields.
- **Omit Empty Fields**: drop fields with null values.

Address operations except Standardize can also return the address in FIAS order (type before the name) instead of
the natural one.

Route points can be an address, a FIAS ID or coordinates. Enter them one by one, or switch **Points Input** to
**Using JSON** and pass an array from the input data, for example
`{{ $json.stops }}` with `["Address as text", {"lat": 59.93, "lon": 30.36, "id": "spb"}]`.

## Usage notes

- Each result becomes a separate n8n item. When nothing is found, the node returns no items and the branch stops. To
  keep the workflow going, turn on **Always Output Data** in the node settings.
- Operations marked **Paid** are charged per request or record from your hintdata.ru balance. Route operations use the
  daily route quota of your plan, then the balance. The other operations count towards the daily quota of your plan.
  Prices and quotas are on the [pricing page](https://hintdata.ru/pricing). In the AI Agent tool list, paid operations
  are marked "(paid)".
- Standardize and Cadastre check every row before sending anything. A row that is empty, or holds an object, a list or
  true/false instead of text or a number, stops the run with an error naming the row, and no request is sent. With
  **On Error: Continue**, such rows become error items and the other rows are processed.
- The check cannot foresee a failure at the API, such as a rate limit or a server error. By default n8n sends the rows
  all at once and shows only the error, although the other rows have been paid for. For large inputs set **On Error** to
  Continue, and in the node's settings add **Request Options > Batching** to stay within the rate limit of your plan.
- Codes mapped from a spreadsheet as numbers get their leading zeros back where the length of the code is fixed: BIC
  `44525225` is sent as `044525225`, an INN of 9 or 11 digits is padded to 10 or 12, a KPP of 8 digits to 9. In
  Reference Data this is done for the country (3 digits), currency (3 digits), tax office (4 digits) and OKTMO (8 digits)
  dictionaries only: country `8` is sent as `008`. Codes of other dictionaries, such as OKVED, postal or passport office
  codes, are sent as they are, so map them as text.
- The node can be used as a tool by the n8n AI Agent.
- Response fields are the same as in the hintdata.ru API. Field names are in English, values are in Russian.

## Compatibility

Tested with n8n 2.48.7.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [hintdata.ru API documentation](https://hintdata.ru/docs) (in Russian)
- [Pricing](https://hintdata.ru/pricing)

## License

[MIT](LICENSE)
