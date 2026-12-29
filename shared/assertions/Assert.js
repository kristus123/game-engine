export class Assert {

	static fieldsPresent(value, fields) {
		Assert.object(value)
		Assert.array(fields)

		const missing = fields.filter(field => !Object.hasOwn(value, field))

		if (missing.length > 0) {
			throw new Error(`Missing required fields: ${missing.join(", ")}`)
		}

		return value
	}

	static blob(x) {
		if (x instanceof Blob) {
			return x
		}
		else {
			throw new TypeError("Expected Blob")
		}
	}

	static audioBuffer(value) {
		if (typeof AudioBuffer != "undefined" && value instanceof AudioBuffer) {
			return value
		}

		throw new TypeError("Expected AudioBuffer")
	}

	static audioNode(value) {
		if (typeof AudioNode != "undefined" && value instanceof AudioNode) {
			return value
		}

		throw new TypeError("Expected AudioNode")
	}

	static numberBetween(value, min, max) {
		if (typeof value == "number" && Number.isFinite(value) && value >= min && value <= max) {
			return value
		}

		throw new RangeError(`Expected a number between ${min} and ${max}, got ${value}`)
	}

	static onlyOneValue(...args) { // codex verify this is correct
		const values = args.filter(v => A.value(v))

		if (values.length == 1) {
			return values[0]
		}
		else {
			throw new Error("Exactly one value must be present")
		}
	}

	static uuid(value) {
		const yes = typeof value == "string" &&
			/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

		if (yes) {
			return value
		}
		else {
			throw new Error("value is not a uuid. value: " + value)
		}
	}

	static object(o) {
		if (A.object(o)) {
			return o
		}
		else {
			throw new Error("expected to be object, but got " + typeof o)
		}
	}

	static ok(httpResponse) {
		if (A.promise(httpResponse)) {
			throw new Error("don't pass a promise into Assert.ok")
		}
		else if (httpResponse.ok) {
			return httpResponse.body
		}
		else {
			console.log(httpResponse)
			throw new Error("Expected httpResponse to be ok, but it is not")
		}
	}

	static number(n) {
		if (A.number) {
			return n
		}
		else {
			throw new Error(n + " is not a number")
		}

	}

	static true(o, msg="") {
		if (o == true) {
			return o
		}
		else {
			throw new Error(msg + ". Should be true, but is: " + o)
		}
	}

	static false(o) {
		if (o == false) {
			return o
		}
		else {
			throw new Error("value should be false, but is: " + o)
		}
	}

	static bool(o) {
		if (A.bool(o)) {
			return o
		}
		else {
			throw new Error("value should be a bool, but is: " + o)
		}
	}

	static jsonObject(o) {
		if (A.jsonObject(o)) {
			return o
		}
		else {
			throw new Error(`not valid json: ${o}`)
		}
	}

	static jsonString(o) {
		if (A.jsonString(o)) {
			return o
		}
		else {
			throw new Error(`string is not valid json: ${o}`)
		}
	}

	static method(m) {
		if (Not.method(m)) {
			throw new Error("not a method!")
		}

		return m
	}

	static notList(e, message = "element is a list") {
		if (Array.isArray(e)) {
			throw new Error(message)
		}
		else {
		}
	}

	static either(value, allowedValues) {
		Assert.array(allowedValues)

		if (!allowedValues.includes(value)) {
			throw new Error(`v: ${value} is invalid. Expected: ${allowedValues.join(", ")}`)
		}
		else {
			return value
		}
	}

	static notZero(n) {
		if (n == 0) {
			throw new Error("number should not be zero")
		}
		else {
			return n
		}
	}

	static notEmpty(n) {
		Assert.array(n)

		if (n.length == 0) {
			throw new Error("list should not be empty")
		}
		else {
			return n
		}
	}

	static array(x, callback=e => {}) {
		if (Not.array(x)) {
			throw new Error("NOT AN ARRAY")
		}
		else {
			for (const e of x) {
				callback(e)
			}

			return x
		}
	}

	static value(v, message) {
		Assert.notNull(v, message)
		return v
	}


	static integer(v) {
		if (Not.integer(v)) {
			throw new Error("Not an integer: " + v)
		}

		return v
	}

	static length(amount, list) {
		if (list.length != amount) {
			throw new Error("xXx")
  		}

		return list
	}

	static null(a, msg) {
		if (A.null(a)) {
			return a
		}
		else {
			throw new Error(msg ?? "wow")
		}
	}

	static notPresent(v) {
		if (v == null) {
			return v
		}
		else if (v == undefined) {
			return v
		}
		else {
			throw new Error("")
		}
	}

	static notNull(x, errorMessage="add own message!") {
		Assert.true(A.notNull(x), errorMessage)
		return x
	}

	static role(role, expectedRole) {
		Assert.value(role)
		Assert.value(expectedRole)

		if (role == expectedRole) {
			return role
		}
		else {
			throw new Error(role + " is not " + expectedRole)
		}
	}

	static adminRole(role) {
		return Assert.role(role, RoleEnum.ADMIN)
	}

	static userRole(role) {
		return Assert.role(role, RoleEnum.USER)
	}

	static unsecureRole(role) {
		return Assert.role(role, RoleEnum.UNSECURE)
	}

	static noNullInArray(array) {
		Assert.notNull(array)

		for (const o of array) {
			Assert.notNull(o)
		}

		return array
	}

	static string(x) {
		if (typeof x == "string") {
			return x
		}
		else {
			throw new Error(x + " is not a string")
		}
	}

	static ofType(o, t) {
		return o instanceof t
	}

	static type(x, classType) {
		if (x instanceof classType) {
		}
		else {
			throw new Error(`${x} is not of expected class`)
		}
	}

	static bothArrayOrObject(a, b) {
		const aIsArray = Array.isArray(a)
		const bIsArray = Array.isArray(b)

		const aIsObject = a != null && typeof a == "object" && !aIsArray
		const bIsObject = b != null && typeof b == "object" && !bIsArray

		if ((aIsArray && bIsArray) || (aIsObject && bIsObject)) {
			return true
		}

		throw new Error("Expected both values to be arrays or object")
	}

	static validJson(value) {
		if (["string", "number", "boolean"].includes(typeof value)) {
			return true
		}
		else if (Array.isArray(value)) {
			for (const item of value) {
				Assert.validJson(item)
			}
			return true
		}
		else if (typeof value == "object") {
			if (Object.getPrototypeOf(value) != Object.prototype) {
				throw new Error("Invalid JSON value")
			}

			for (const item of Object.values(value)) {
				Assert.validJson(item)
			}

			return true
		}
		else {
			throw new Error("Invalid JSON value")
		}
	}

}
