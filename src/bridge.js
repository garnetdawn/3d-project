const listeners = new Map();

export let scrollProgress = 0;
export let currentSectionId = 'home';

export function on(eventName, listener) {
    if (typeof eventName !== 'string' || eventName.length === 0) {
        throw new TypeError('Event name must be a non-empty string.');
    }
    if (typeof listener !== 'function') {
        throw new TypeError('Event listener must be a function.');
    }

    let eventListeners = listeners.get(eventName);
    if (!eventListeners) {
        eventListeners = new Set();
        listeners.set(eventName, eventListeners);
    }
    eventListeners.add(listener);

    return () => {
        eventListeners.delete(listener);
        if (eventListeners.size === 0) listeners.delete(eventName);
    };
}

export function emit(eventName, data) {
    const eventListeners = listeners.get(eventName);
    if (!eventListeners) return;

    for (const listener of [...eventListeners]) {
        listener(data);
    }
}

export function setScrollState(progress, sectionId) {
    if (!Number.isFinite(progress)) {
        throw new TypeError('Scroll progress must be a finite number.');
    }
    if (typeof sectionId !== 'string' || sectionId.length === 0) {
        throw new TypeError('Current section id must be a non-empty string.');
    }

    const previousSectionId = currentSectionId;
    scrollProgress = Math.min(Math.max(progress, 0), 1);
    currentSectionId = sectionId;

    emit('scroll:change', { scrollProgress, currentSectionId });
    if (sectionId !== previousSectionId) emit('section:change', sectionId);
}
