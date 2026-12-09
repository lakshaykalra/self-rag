const chatForm = document.querySelector("#chat-form");
const questionInput = document.querySelector("#question-input");
const sendButton = document.querySelector("#send-button");
const messages = document.querySelector("#messages");
const welcome = document.querySelector("#welcome");
const conversation = document.querySelector("#conversation");
const questionLength = document.querySelector("#question-length");
const fileInput = document.querySelector("#file-input");
const directoryInput = document.querySelector("#directory-input");
const dropzone = document.querySelector("#dropzone");
const uploadQueue = document.querySelector("#upload-queue");
const queueList = document.querySelector("#queue-list");
const queueCount = document.querySelector("#queue-count");
const uploadFeedback = document.querySelector("#upload-feedback");
const clearUploadsButton = document.querySelector("#clear-uploads");
const supportedExtensions = new Set(["pdf", "docx", "txt", "md"]);
const selectedUploads = new Map();
let requestPending = false;

function makeThreadId() {
	return globalThis.crypto?.randomUUID?.() ?? `thread-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getThreadId() {
	try {
		let threadId = sessionStorage.getItem("enterprise-self-rag-thread-id");
		if (!threadId) {
			threadId = makeThreadId();
			sessionStorage.setItem("enterprise-self-rag-thread-id", threadId);
		}
		return threadId;
	} catch {
		return makeThreadId();
	}
}

let threadId = getThreadId();

function createElement(tagName, className, text) {
	const element = document.createElement(tagName);
	if (className) element.className = className;
	if (text !== undefined) element.textContent = text;
	return element;
}

function scrollToLatest() {
	conversation.scrollTop = conversation.scrollHeight;
}

function updateComposer() {
	const value = questionInput.value;
	questionInput.style.height = "auto";
	questionInput.style.height = `${Math.min(questionInput.scrollHeight, 150)}px`;
	questionLength.textContent = `${value.length} / 2000`;
	sendButton.disabled = requestPending || value.trim().length < 2;
}

function addUserMessage(question) {
	const wrapper = createElement("article", "message user-message");
	wrapper.append(createElement("div", "user-bubble", question));
	messages.append(wrapper);
	scrollToLatest();
}

function addTypingMessage() {
	const wrapper = createElement("article", "message assistant-message");
	const heading = createElement("div", "assistant-heading");
	heading.append(createElement("span", "assistant-mark", "e"));
	heading.append(createElement("span", "assistant-name", "Enterprise self rag"));
	wrapper.append(heading);

	const indicator = createElement("div", "typing-indicator");
	indicator.setAttribute("role", "status");
	indicator.setAttribute("aria-label", "Generating response");
	indicator.append(createElement("span"), createElement("span"), createElement("span"));
	indicator.append(document.createTextNode("Thinking"));
	wrapper.append(indicator);
	messages.append(wrapper);
	scrollToLatest();
	return wrapper;
}

function normalizeSupport(value) {
	const normalized = String(value ?? "").toLowerCase();
	if (normalized.includes("fully")) return { label: "Fully supported", style: "good" };
	if (normalized.includes("partial")) return { label: "Partially supported", style: "caution" };
	if (normalized.includes("not_supported") || normalized.includes("no_support")) {
		return { label: "Not supported", style: "caution" };
	}
	return { label: value || "Not checked", style: "" };
}

function addMetaTag(container, label, value, style = "") {
	const tag = createElement("span", `meta-tag ${style}`.trim());
	tag.append(document.createTextNode(`${label} `));
	tag.append(createElement("strong", "", value));
	container.append(tag);
}

function addAssistantMessage(data) {
	const wrapper = createElement("article", "message assistant-message");
	const heading = createElement("div", "assistant-heading");
	heading.append(createElement("span", "assistant-mark", "e"));
	heading.append(createElement("span", "assistant-name", "Enterprise self rag"));
	heading.append(createElement("span", "message-time", "just now"));
	wrapper.append(heading);
	wrapper.append(createElement("div", "answer-text", data.answer || "No answer was returned."));

	const evidence = Array.isArray(data.evidences) ? data.evidences.filter(Boolean) : [];
	const evidencePanel = createElement("section", "evidence-panel");
	const evidenceHeader = createElement("div", "evidence-header");
	const evidenceTitle = createElement("div", "evidence-title");
	evidenceTitle.append(createElement("span", "", "▤"));
	evidenceTitle.append(document.createTextNode("Evidence from your documents"));
	evidenceHeader.append(evidenceTitle);
	evidenceHeader.append(createElement("span", "evidence-count", `${evidence.length} ${evidence.length === 1 ? "quote" : "quotes"}`));
	evidencePanel.append(evidenceHeader);
	if (evidence.length) {
		evidence.forEach((quote) => evidencePanel.append(createElement("blockquote", "evidence-quote", quote)));
	} else {
		evidencePanel.append(createElement("blockquote", "evidence-quote", "No supporting excerpts were returned for this response."));
	}
	wrapper.append(evidencePanel);

	const metadata = createElement("div", "answer-meta");
	const support = normalizeSupport(data.sup_result);
	addMetaTag(metadata, "Grounding", support.label, support.style);
	addMetaTag(metadata, "Retrieval", data.is_retrieval_required ? "Used" : "Not needed");
	addMetaTag(metadata, "Attempts", String(data.tries ?? 0));
	wrapper.append(metadata);

	const details = document.createElement("details");
	details.className = "response-details";
	details.append(createElement("summary", "", "Response details"));
	const detailContent = createElement("div", "detail-content");
	if (data.is_use_result) {
		const usefulness = data.is_use_result.toLowerCase().includes("not") ? "Needs review" : "Useful";
		addMetaTag(detailContent, "Answer quality", usefulness);
	}
	if (data.reason) detailContent.append(createElement("p", "", data.reason));
	if (data.context) {
		detailContent.append(createElement("strong", "", "Retrieved context"));
		detailContent.append(createElement("p", "", data.context));
	}
	details.append(detailContent);
	wrapper.append(details);
	messages.append(wrapper);
	scrollToLatest();
}

function addErrorMessage(message) {
	const wrapper = createElement("article", "message assistant-message");
	const heading = createElement("div", "assistant-heading");
	heading.append(createElement("span", "assistant-mark", "e"));
	heading.append(createElement("span", "assistant-name", "Enterprise self rag"));
	wrapper.append(heading);
	wrapper.append(createElement("div", "error-message", message));
	messages.append(wrapper);
	scrollToLatest();
}

async function submitQuestion(question) {
	requestPending = true;
	updateComposer();
	welcome.hidden = true;
	addUserMessage(question);
	const pendingMessage = addTypingMessage();
	questionInput.value = "";
	updateComposer();

	try {
		const response = await fetch("/api/chat", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ question, thread_id: threadId }),
		});
		const result = await response.json();
		if (!response.ok) {
			const detail = typeof result.detail === "string" ? result.detail : "The chat request could not be completed.";
			throw new Error(detail);
		}
		pendingMessage.remove();
		addAssistantMessage(result);
	} catch (error) {
		pendingMessage.remove();
		addErrorMessage(error instanceof Error ? error.message : "Unable to reach the chat service. Please try again.");
	} finally {
		requestPending = false;
		questionInput.focus();
		updateComposer();
	}
}

chatForm.addEventListener("submit", (event) => {
	event.preventDefault();
	const question = questionInput.value.trim();
	if (question.length >= 2 && !requestPending) submitQuestion(question);
});

questionInput.addEventListener("input", updateComposer);
questionInput.addEventListener("keydown", (event) => {
	if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
		event.preventDefault();
		chatForm.requestSubmit();
	}
});

document.querySelectorAll(".suggestion").forEach((button) => {
	button.addEventListener("click", () => {
		questionInput.value = button.textContent.trim();
		updateComposer();
		chatForm.requestSubmit();
	});
});

function startNewChat() {
	threadId = makeThreadId();
	try { sessionStorage.setItem("enterprise-self-rag-thread-id", threadId); } catch { /* Storage can be unavailable in private browsing. */ }
	messages.replaceChildren();
	welcome.hidden = false;
	questionInput.value = "";
	updateComposer();
	questionInput.focus();
}

document.querySelectorAll("#new-chat, #mobile-new-chat").forEach((button) => button.addEventListener("click", startNewChat));

function fileSize(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function renderUploadQueue() {
	const uploads = [...selectedUploads.values()];
	uploadQueue.hidden = uploads.length === 0;
	queueList.replaceChildren();
	const totalSize = uploads.reduce((total, upload) => total + upload.file.size, 0);
	queueCount.textContent = `${uploads.length} ${uploads.length === 1 ? "file" : "files"} selected · ${fileSize(totalSize)}`;

	uploads.slice(0, 12).forEach(({ file, displayName }) => {
		const row = createElement("li", "queue-file");
		row.append(createElement("span", "queue-file-icon", "▤"));
		row.append(createElement("span", "queue-file-name", displayName));
		row.append(createElement("span", "queue-file-size", fileSize(file.size)));
		queueList.append(row);
	});
	if (uploads.length > 12) {
		queueList.append(createElement("li", "queue-file-name", `and ${uploads.length - 12} more`));
	}
}

function addSelectedFiles(files) {
	let added = 0;
	let rejected = 0;
	for (const item of files) {
		const file = item.file ?? item;
		const displayName = item.displayName ?? (file.webkitRelativePath || file.name);
		const extension = file.name.split(".").pop()?.toLowerCase();
		if (!supportedExtensions.has(extension)) {
			rejected += 1;
			continue;
		}
		const key = `${displayName}:${file.size}:${file.lastModified}`;
		if (!selectedUploads.has(key)) {
			selectedUploads.set(key, { file, displayName });
			added += 1;
		}
	}
	uploadFeedback.textContent = rejected
		? `${rejected} unsupported ${rejected === 1 ? "file was" : "files were"} skipped. Choose PDF, DOCX, TXT, or MD files.`
		: added
			? "Files are selected locally. They have not been uploaded."
			: "No new supported files were selected.";
	renderUploadQueue();
}

document.querySelectorAll("[data-file-picker]").forEach((button) => {
	button.addEventListener("click", () => {
		const picker = button.dataset.filePicker === "folder" ? directoryInput : fileInput;
		picker.click();
	});
});

fileInput.addEventListener("change", () => {
	addSelectedFiles([...fileInput.files]);
	fileInput.value = "";
});

directoryInput.addEventListener("change", () => {
	addSelectedFiles([...directoryInput.files]);
	directoryInput.value = "";
});

clearUploadsButton.addEventListener("click", () => {
	selectedUploads.clear();
	uploadFeedback.textContent = "Selected files cleared.";
	renderUploadQueue();
});

function readDirectoryEntry(entry) {
	if (entry.isFile) {
		return new Promise((resolve) => entry.file((file) => resolve([{ file, displayName: entry.fullPath.replace(/^\//, "") }]), () => resolve([])));
	}
	if (!entry.isDirectory) return Promise.resolve([]);
	const reader = entry.createReader();
	return new Promise((resolve) => {
		const entries = [];
		const readBatch = () => reader.readEntries(async (batch) => {
			if (!batch.length) {
				resolve((await Promise.all(entries.map(readDirectoryEntry))).flat());
				return;
			}
			entries.push(...batch);
			readBatch();
		}, () => resolve([]));
		readBatch();
	});
}

dropzone.addEventListener("dragover", (event) => {
	event.preventDefault();
	dropzone.classList.add("is-dragging");
});
dropzone.addEventListener("dragleave", (event) => {
	if (!dropzone.contains(event.relatedTarget)) dropzone.classList.remove("is-dragging");
});
dropzone.addEventListener("drop", async (event) => {
	event.preventDefault();
	dropzone.classList.remove("is-dragging");
	const items = [...(event.dataTransfer?.items ?? [])];
	const entries = items.map((item) => item.webkitGetAsEntry?.()).filter(Boolean);
	const files = entries.length
		? (await Promise.all(entries.map(readDirectoryEntry))).flat()
		: [...(event.dataTransfer?.files ?? [])];
	addSelectedFiles(files);
});

updateComposer();
