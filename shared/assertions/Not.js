export const Not = ProxyObject({
	__onGetMissing: method => (...args) => !A[method](...args),
})
