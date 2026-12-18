export const COLORS = Object.freeze({
    deepIndigo: 0x020024,
    indigoPurple: 0x2c0979,
    neonPurple: 0xc800ff,
    nearBlack: 0x080015,
    boxFill: '#00000068',
    neonCyan: 0x01f1d9,
    darkTeal: 0x069398,
    brightBlue: 0x0091ff,
    electricBlue: 0x0033ff,
    neonPink: 0xff33ff,
    white: 0xffffff,
});

export const PAGE_GRADIENT_STOPS = [
    { offset: 0, color: COLORS.deepIndigo },
    { offset: 0.25, color: COLORS.deepIndigo },
    { offset: 0.66, color: COLORS.indigoPurple },
    { offset: 1, color: COLORS.neonPurple },
];

export const SECTION_IDS = Object.freeze({
    LANDING: 'home',
    APPRENTICESHIP: 'apprenticeship',
    LIBRARY: 'library',
});

export const LANDING_PROGRESS_RANGE = Object.freeze({
    start: 0,
    endAt: SECTION_IDS.APPRENTICESHIP,
});
export const APPRENTICESHIP_PROGRESS_RANGE = Object.freeze({
    startAt: SECTION_IDS.APPRENTICESHIP,
    endAt: SECTION_IDS.LIBRARY,
});
export const LIBRARY_PROGRESS_RANGE = Object.freeze({
    startAt: SECTION_IDS.LIBRARY,
    end: 1,
});

export const SECTION_PROGRESS_RANGES = Object.freeze({
    [SECTION_IDS.LANDING]: LANDING_PROGRESS_RANGE,
    [SECTION_IDS.APPRENTICESHIP]: APPRENTICESHIP_PROGRESS_RANGE,
    [SECTION_IDS.LIBRARY]: LIBRARY_PROGRESS_RANGE,
});
export const SECTION_RANGE_VIEWPORT_FRACTION = 0.5;

export const APP_MAX_RESOLUTION = 2;
export const BOOK_VIEW_INITIAL_SIZE = 256;
export const PIXELATION_SIZE = 4;
export const BOOK_DEFAULT_PITCH = 1;
export const BOOK_DEFAULT_YAW = 0.2;
export const BOOK_IDLE_YAW_SPEED = 0.2;
export const BOOK_ROTATION_EASE_MS = 600;
export const BOOK_DRAG_SENSITIVITY = 0.01;
export const BOOK_CLICK_DRAG_THRESHOLD = 6;
export const BOOK_TARGET_HEIGHT = 1.8;
export const BOOK_CAMERA_MARGIN = 1.09;
export const BOOK_PHASE_JITTER_FRACTION = 0.5;
export const TOWER_MAX_YAW = 0.16;
export const TOWER_MAX_HORIZONTAL_OFFSET = 0.3;
export const TOWER_MAX_VERTICAL_OFFSET = 0.2;
export const TOWER_LANDING_Y_OFFSET = -1.5;
export const TOWER_TILT_EASE_MS = 220;
export const SCROLL_LERP_FACTOR = 0.08;
export const MAGIC_OVERLAY_ALPHA = 0.5;
export const POPUP_MAGIC_BOTTOM_ALPHA = 0.35;
export const MAGIC_BOTTOM_FADE_DURATION_MS = 700;
export const TOWER_TARGET_HEIGHT = 12;
export const TOWER_BASE_X_FACTOR = -0.1;
export const TOWER_TOP_CAMERA_DISTANCE_FACTOR = 2;
export const TOWER_TOP_TARGET_FACTOR = 0.1;
export const TOWER_CAMERA_FIT_MARGIN = 1.2;
export const BORROW_STEP_MS = 2000;
export const BORROW_TOTAL_MS = 8000;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
