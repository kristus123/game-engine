export const JsonHttpClient = ProxyObject({
	__onGetMissing: routeName => async ({ body, contentType, ok, error, timeoutMs } = {}) => { // allow-null

		return await LowLevelHttpClient.post({
			routeName: routeName,
			body: body,
			formatBody: async r => {
				try {
					return await r.json()
				}
				catch (e) {
					throw new Error(`${routeName}: response is expected to be json, but it seems to not be`)
				}
			},
			contentType: body ? "application/json" : null,
			timeoutMs: timeoutMs,
			ok: ok,
			error: error,
		})
	},
})
