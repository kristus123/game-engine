import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import { TranspileContent } from "../dev/transpiler/TranspileContent.js"

const base = {
	IfCondition: { validate: Boolean },
	Assert: { notNull: value => assert.ok(value != null) },
}

function load(file, globals, name) {
	const source = TranspileContent(file, readFileSync(file, "utf8"), []).replace(/^import .*$/gm, "").replace(/^export (async function|function|class) /gm, "$1 ").replace("export default", "const definition =")
	return new Function(...Object.keys(globals), source + `\nreturn ${name}`)(...Object.values(globals))
}

function element() {
	return {
		value: "", disabled: false, hidden: false, textContent: "", listeners: {},
		classList: { toggle() {} },
		addEventListener(event, callback) {
			this.listeners[event] = callback
		},
		async click() {
			if (!this.disabled) {
				await this.listeners.click?.()
			}
		},
	}
}

function pageFixture() {
	const recordings = []
	const translations = []
	const speech = []
	const tracks = [{ stopped: false, stop() { this.stopped = true } }]
	const stream = { getTracks: () => tracks }
	const Transcribe = async (blob, options) => {
		recordings.push({ blob, signal: options.signal })
		return { text: "spoken phrase", languages: [{ code: "en" }] }
	}
	const TranslateText = async (text, sourceLanguage, targetLanguage, options) => {
		translations.push({ text, sourceLanguage, targetLanguage, signal: options.signal })
		return "翻訳"
	}
	const Tts = async (text, options) => speech.push({ text, ...options })
	class MediaRecorder {
		static isTypeSupported() {
			return true
		}

		constructor(_stream, options) {
			this.mimeType = options.mimeType
			this.state = "inactive"
		}

		start() {
			this.state = "recording"
		}

		stop() {
			this.state = "inactive"
			this.onstop?.()
		}
	}
	const file = "frontend/apps/google_translate/translate-page.js"
	const definition = load(file, {
		...base,
		Transcribe,
		TranslateText,
		Tts,
		AbortController,
		Blob,
		MediaRecorder,
		navigator: { mediaDevices: { getUserMedia: async () => stream } },
		globalThis: { speechSynthesis: { cancel() {} } },
	}, "definition")
	const html = Object.fromEntries(["toggleRecording", "translationStatus", "translationResult", "sourceHeading", "targetHeading", "sourceText", "translatedText", "detectedLanguages"].map(key => [key, element()]))
	html.querySelector = () => element()
	definition.onFirstDomAdd({ html })
	return { html, recordings, translations, speech, tracks, remove: () => definition.onDomRemove({ html }) }
}

test("Start and Stop use the selected direction and speak with Tts", async () => {
	const f = pageFixture()
	await f.html.toggleRecording.click()
	assert.equal(f.html.toggleRecording.textContent, "Stop")
	await f.html.toggleRecording.click()
	await new Promise(resolve => setTimeout(resolve, 0))
	assert.equal(f.html.translationResult.hidden, false)
	assert.equal(f.html.sourceHeading.textContent, "English")
	assert.equal(f.html.targetHeading.textContent, "Japanese")
	assert.equal(f.html.sourceText.textContent, "spoken phrase")
	assert.equal(f.html.translatedText.textContent, "翻訳")
	assert.equal(f.translations[0].text, "spoken phrase")
	assert.equal(f.translations[0].sourceLanguage, "en")
	assert.equal(f.translations[0].targetLanguage, "ja")
	assert.deepEqual(f.speech, [{ text: "翻訳", language: "ja" }])
	assert.equal(f.html.toggleRecording.textContent, "Start recording")
})

test("starting a recording clears previous translation output", async () => {
	const f = pageFixture()
	f.html.sourceText.textContent = "old source"
	f.html.translatedText.textContent = "old translation"
	f.html.detectedLanguages.textContent = "old languages"
	f.html.detectedLanguages.hidden = false
	await f.html.toggleRecording.click()
	assert.equal(f.html.translationResult.hidden, false)
	assert.equal(f.html.sourceText.textContent, "")
	assert.equal(f.html.translatedText.textContent, "")
	assert.equal(f.html.detectedLanguages.textContent, "")
	assert.equal(f.html.detectedLanguages.hidden, true)
})

test("leaving during recording cancels microphone capture", async () => {
	const f = pageFixture()
	await f.html.toggleRecording.click()
	f.remove()
	assert.equal(f.tracks[0].stopped, true)
	assert.equal(f.html.request, 2)
})

test("backend translates in the selected direction and returns text only", async () => {
	const route = {}
	const requests = []
	const endpoint = "backend/http/endpoints/TranslateTextEndpoint.js"
	load(endpoint, {
		...base, UnsecureRoute: route, Secrets: { openAiToken: "private" },
		fetch: async (url, options) => {
			requests.push({ url, body: JSON.parse(options.body) })
			return { ok: true, json: async () => ({ output: [{ content: [{ type: "output_text", text: "こんにちは" }] }] }) }
		},
	}, "UnsecureRoute")
	const result = await route.translateText({ body: { text: "hello", source: "en", target: "ja" }, userId: "user" })
	assert.equal(requests[0].body.model, "gpt-4.1-mini")
	assert.equal(result.translation, "こんにちは")
	assert.equal(result.audio, undefined)
})

test("shared Tts selects the requested language and rejects when speech is unavailable", async () => {
	const voices = [{ lang: "en-US" }, { lang: "ja-JP" }]
	let utterance
	const synthesis = {
		getVoices: () => voices,
		cancel() {},
		speak(value) {
			utterance = value; value.onend()
		},
	}
	const tts = load("frontend/tools/ai/google/Tts.js", {
		...base, globalThis: { speechSynthesis: synthesis }, speechSynthesis: synthesis,
		SpeechSynthesisUtterance: class {
			constructor(text) {
				this.text = text
			}
		},
		TtsVoices: { active: voices[0] },
	}, "Tts")
	await tts("こんにちは", { language: "ja" })
	assert.equal(utterance.voice, voices[1])
	assert.equal(utterance.lang, "ja")
	const unavailable = load("frontend/tools/ai/google/Tts.js", { ...base, globalThis: {} }, "Tts")
	await assert.rejects(unavailable("Hello"), /unavailable/)
})
