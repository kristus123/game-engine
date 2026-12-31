function setState(html, state, message) {
	html.status = state
	html.shell.classList.toggle("is-recording", state != "idle")
	html.toggleRecording.disabled = state == "processing"
	html.toggleRecording.textContent = state == "recording" ? "Stop" : state == "processing" ? "Translating…" : "Start recording"
	html.toggleRecording.classList.toggle("is-listening", state == "recording")
	html.translationStatus.textContent = message
}

function clearResult(html) {
	globalThis.speechSynthesis?.cancel()
	html.translationResult.hidden = true
	html.sourceText.textContent = ""
	html.translatedText.textContent = ""
	html.detectedLanguages.textContent = ""
	html.detectedLanguages.hidden = true
	html.targetLanguage = null
}

const languageNames = { en: "English", ja: "Japanese" }

function normalizeLanguage(code) {
	const base = code.toLowerCase().split("-")[0]
	return ({ eng: "en", jpn: "ja" })[base] || base
}

function stopTracks(stream) { // allow-null
	stream?.getTracks().forEach(track => track.stop())
}

async function startRecording(html) {
	const request = ++html.request
	clearResult(html)
	html.translationResult.hidden = false
	try {
		// Capture and playback are separate. Avoid Android's voice-call processing
		// and the audio routing changes it can introduce before TTS playback.
		const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
		if request != html.request {
			stopTracks(stream)
			return
		}
		const mimeType = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find(type => MediaRecorder.isTypeSupported(type))
		const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {})
		const chunks = []
		html.stream = stream
		html.recorder = recorder
		recorder.ondataavailable = event => {
			if event.data.size > 0 {
				chunks.push(event.data)
			}
		}
		recorder.onerror = () => {
			if request == html.request {
				html.request++
				stopTracks(stream)
				html.stream = null
				html.recorder = null
				setState(html, "idle", "Recording failed. Please try again.")
			}
		}
		recorder.onstop = () => {
			stopTracks(stream)
			html.stream = null
			html.recorder = null
			if request == html.request {
				processRecording(html, request, new Blob(chunks, { type: recorder.mimeType }))
			}
		}
		recorder.start()
		setState(html, "recording", "Recording… Press stop when you’re done.")
	}
	catch (error) {
		if request == html.request {
			setState(html, "idle", error.name == "NotAllowedError" ? "Microphone access was denied. Allow it in your browser and try again." : error.message)
		}
	}
}

async function processRecording(html, request, blob) {
	const controller = new AbortController()
	html.controller = controller
	setState(html, "processing", "Transcribing your recording…")
	try {
		const transcription = await Transcribe(blob, { signal: controller.signal, includeMetadata: true })
		if request != html.request {
			return
		}
		const source = transcription.text
		if !source {
			throw new Error("No speech was detected. Try recording again.")
		}
		const detectedCodes = transcription.languages.map(language => language.code).filter(code => typeof code == "string")
		const detectedSource = detectedCodes.map(normalizeLanguage).find(code => code == "en" || code == "ja")
		if !detectedSource {
			throw new Error("I couldn't detect English or Japanese. Please try again and speak clearly in English or Japanese.")
		}
		const actualDirection = { source: detectedSource, target: detectedSource == "en" ? "ja" : "en" }
		html.targetLanguage = actualDirection.target
		html.sourceHeading.textContent = languageNames[actualDirection.source]
		html.targetHeading.textContent = languageNames[actualDirection.target]
		html.detectedLanguages.textContent = detectedCodes.length
			? `Detected by gpt-transcribe: ${detectedCodes.map(code => `${languageNames[normalizeLanguage(code)] || code} (${code})`).join(", ")}`
			: "Detected by gpt-transcribe: no reliable language result"
		html.detectedLanguages.hidden = false
		html.sourceText.textContent = source
		html.translationResult.hidden = false
		setState(html, "processing", "Translating…")
		const translated = await TranslateText(source, actualDirection.source, actualDirection.target, { signal: controller.signal })
		if request != html.request {
			return
		}
		html.translatedText.textContent = translated
		setState(html, "idle", "Playing translation…")
		try {
			await Tts(translated, { language: actualDirection.target })
			if request == html.request {
				html.translationStatus.textContent = ""
			}
		}
		catch (error) {
			if request == html.request {
				setState(html, "idle", `Translation is ready, but speech playback failed: ${error.message}`)
			}
		}
	}
	catch (error) {
		if request == html.request {
			setState(html, "idle", error.name == "AbortError" ? "Translation cancelled." : error.message)
		}
	}
	finally {
		if html.controller == controller {
			html.controller = null
		}
	}
}

function stopRecording(html) {
	if html.recorder?.state == "recording" {
		setState(html, "processing", "Preparing your recording…")
		html.recorder.stop()
		stopTracks(html.stream)
		html.stream = null
	}
}

export default {
	page: {
		persistOnClose: true,
		onOpen: ({ html }) => setState(html, "idle", "Ready. Speak English or Japanese."),
		onClose: ({ html }) => {
			html.request++
			html.controller?.abort()
			html.controller = null
			html.recorder?.stop()
			stopTracks(html.stream)
			html.recorder = null
			html.stream = null
		},
	},
	onFirstDomAdd: ({ html }) => {
		html.status = "idle"
		html.request = 0
		html.recorder = null
		html.stream = null
		html.controller = null
		html.targetLanguage = null
		html.shell = html.querySelector(".translate-shell")
		html.toggleRecording.addEventListener("click", () => {
			if html.status == "idle" {
				return startRecording(html)
			}
			if html.status == "recording" {
				stopRecording(html)
			}
		})
		setState(html, "idle", "Ready. Speak English or Japanese.")
	},
}
