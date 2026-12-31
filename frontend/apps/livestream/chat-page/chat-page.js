function setDictationState(html, state, message = "") {
	html.voiceState = state
	html.dictate.disabled = state == "opening" || state == "transcribing"
	html.dictate.content = state == "recording" ? "Stop" : "Speak"
	html.message.disabled = state != "idle"
	html.send.hidden = state != "idle"
	html.dictationStatus.content = message
}

function cancelDictation(html) {
	clearTimeout(html.voiceTimer)
	html.voiceController?.abort()
	html.recording?.cancel()
	html.recording = null
	html.voiceController = null
	setDictationState(html, "idle")
}

export default {
	page: {
		persistOnClose: true,
		onOpen: ({ html }) => setDictationState(html, "idle"),
		onClose: ({ html }) => cancelDictation(html),
	},
	onFirstDomAdd: ({ html }) => {
		html.recording = null
		html.voiceController = null
		html.voiceTimer = null
		html.voiceState = "idle"
		html.dictate.hidden = !globalThis.isSecureContext || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder == "undefined"
		const addLine = ({ name, message }) => {
			html.chatHistory.add(H.create("chat-line", {
				slots: {
					name: name,
					message: message,
				},
			}))
			while (html.chatHistory.children.length > 200) {
				html.chatHistory.firstElementChild.remove()
			}
			html.chatHistory.scrollTop = html.chatHistory.scrollHeight
		}
		Chat.history.forEach(addLine)
		Chat.onMessage(addLine)
	},
	methods: {
		close: () => Page.close(),
		toggleDictation: async (html) => {
			if html.voiceState != "idle" && html.voiceState != "recording" {
				return
			}
			const controller = html.voiceController ?? new AbortController()
			html.voiceController = controller
			try {
				if html.recording {
					clearTimeout(html.voiceTimer)
					const recording = html.recording
					html.recording = null
					setDictationState(html, "transcribing", "Transcribing…")
					const blob = await recording.stop()
					const text = await Transcribe(blob, { signal: controller.signal })
					if controller.signal.aborted || !html.isConnected {
						return
					}
					html.message.value = [html.message.value.trim(), text].filter(Boolean).join(" ").slice(0, 2_000)
					setDictationState(html, "idle", text ? "Ready to send" : "No speech detected")
				}
				else {
					setDictationState(html, "opening", "Opening microphone…")
					const recording = await RecordAudio({
						signal: controller.signal,
						onError: () => {
							if html.voiceController != controller || controller.signal.aborted {
								return
							}
							cancelDictation(html)
							setDictationState(html, "idle", "Microphone recording failed")
						},
					})
					if controller.signal.aborted || !html.isConnected {
						recording.cancel()
						return
					}
					html.recording = recording
					setDictationState(html, "recording", "Recording… (up to 60s)")
					html.voiceTimer = setTimeout(async () => {
						const options = await html.whenReady()
						if html.voiceController == controller && !controller.signal.aborted {
							await options.methods.toggleDictation()
						}
					}, 60_000)
				}
			}
			catch (error) {
				if !controller.signal.aborted {
					setDictationState(html, "idle", error.name == "NotAllowedError" ? "Allow microphone access to use Speak" : error.message)
				}
			}
			finally {
				if html.voiceController == controller && html.voiceState != "recording" {
					controller.abort()
					html.voiceController = null
				}
			}
		},
		sendMessage: (html) => {
			const message = html.message.value
			Chat.sendMessage(message)
			html.message.clear()
		},
	},
}
