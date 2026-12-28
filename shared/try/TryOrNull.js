export async function TryOrNull(callback) {
	try {
		return await callback()
	}
	catch (e) {
		console.log(e)
		return null
	}
}
