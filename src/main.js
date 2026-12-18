import {
    Application,
    Assets,
    Container,
    FillGradient,
    Graphics,
    Sprite,
} from 'pixi.js';
import { AdvancedBloomFilter, PixelateFilter } from 'pixi-filters';
import { Container3D, DirectionalLight, Model3D, View3D } from '@pixi/3d';
import { currentSectionId, on, scrollProgress, setScrollState } from './bridge.js';
import magicBottomVideoUrl from '../.assets/magic-bottom.webm';
import magicSidesVideoUrl from '../.assets/magic-sides.webm';
import book1ModelUrl from '../3d/book_1.glb?url';
import book2ModelUrl from '../3d/book_2.glb?url';
import book3ModelUrl from '../3d/book_3.glb?url';
import book4ModelUrl from '../3d/book_4.glb?url';
import book5ModelUrl from '../3d/book_5.glb?url';
import book6ModelUrl from '../3d/book_6.glb?url';
import towerModelUrl from '../3d/wizards_tower-compressed.glb?url';
import books from './books.json';
import borrowMessages from './content/borrowMessages.js';
import {
    APP_MAX_RESOLUTION,
    BOOK_CAMERA_MARGIN,
    BOOK_CLICK_DRAG_THRESHOLD,
    BOOK_DEFAULT_PITCH,
    BOOK_DEFAULT_YAW,
    BOOK_DRAG_SENSITIVITY,
    BOOK_IDLE_YAW_SPEED,
    BOOK_PHASE_JITTER_FRACTION,
    BOOK_ROTATION_EASE_MS,
    BOOK_TARGET_HEIGHT,
    BOOK_VIEW_INITIAL_SIZE,
    BORROW_STEP_MS,
    BORROW_TOTAL_MS,
    COLORS,
    EMAIL_PATTERN,
    MAGIC_BOTTOM_FADE_DURATION_MS,
    MAGIC_OVERLAY_ALPHA,
    POPUP_MAGIC_BOTTOM_ALPHA,
    PAGE_GRADIENT_STOPS,
    PIXELATION_SIZE,
    SCROLL_LERP_FACTOR,
    SECTION_IDS,
    SECTION_PROGRESS_RANGES,
    SECTION_RANGE_VIEWPORT_FRACTION,
    TOWER_BASE_X_FACTOR,
    TOWER_MAX_HORIZONTAL_OFFSET,
    TOWER_MAX_VERTICAL_OFFSET,
    TOWER_MAX_YAW,
    TOWER_LANDING_Y_OFFSET,
    TOWER_CAMERA_FIT_MARGIN,
    TOWER_TOP_CAMERA_DISTANCE_FACTOR,
    TOWER_TOP_TARGET_FACTOR,
    TOWER_TARGET_HEIGHT,
    TOWER_TILT_EASE_MS,
} from './constants.js';

const BOOK_MODEL_URLS = Object.freeze({
    '/3d/book_1.glb': book1ModelUrl,
    '/3d/book_2.glb': book2ModelUrl,
    '/3d/book_3.glb': book3ModelUrl,
    '/3d/book_4.glb': book4ModelUrl,
    '/3d/book_5.glb': book5ModelUrl,
    '/3d/book_6.glb': book6ModelUrl,
});

function requireElement(selector, Constructor) {
    const element = document.querySelector(selector);
    if (!(element instanceof Constructor)) {
        throw new Error(`Required page element "${selector}" was not found.`);
    }
    return element;
}

function getBookModelUrl(modelSrc) {
    const url = BOOK_MODEL_URLS[modelSrc];
    if (!url) {
        throw new Error(`No bundled book model matches "${modelSrc}".`);
    }
    return url;
}

function renderCatalog(bookData) {
    const productGrid = requireElement('.product-grid', HTMLElement);
    const categoryList = requireElement('.category-list', HTMLUListElement);

    const items = bookData.map((book) => {
        const card = document.createElement('article');
        card.className = 'product-card';
        card.dataset.bookId = book.id;
        card.dataset.category = book.category;

        const viewer = document.createElement('div');
        viewer.className = 'product-card__viewer';
        viewer.dataset.modelView = '';
        viewer.setAttribute('role', 'img');
        viewer.setAttribute('aria-label', `Interactive 3D model of ${book.title}`);

        const details = document.createElement('div');
        details.className = 'product-card__details paper-panel';

        const description = document.createElement('div');
        const title = document.createElement('h3');
        title.textContent = book.title;
        const summary = document.createElement('p');
        summary.textContent = book.description;
        description.append(title, summary);

        const openButton = document.createElement('button');
        openButton.className = 'product-card__open';
        openButton.type = 'button';
        openButton.textContent = 'View details';
        openButton.setAttribute('aria-label', `View details: ${book.title}`);

        details.append(description, openButton);
        card.append(viewer, details);

        return {
            book,
            card,
            viewer,
            openButton,
            view: null,
            fitCamera: null,
            updateRotation: null,
            source: null,
            initialYawOffset: 0,
        };
    });

    productGrid.replaceChildren(...items.map((item) => item.card));

    const categories = [...new Set(bookData.map((book) => book.category))];
    categoryList.replaceChildren();
    const filterButtons = ['All books', ...categories].map((label, index) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        const category = index === 0 ? '*' : label;

        button.className = 'category-filter';
        button.type = 'button';
        button.textContent = label;
        button.dataset.categoryFilter = category;
        button.setAttribute('aria-pressed', String(index === 0));
        item.append(button);
        categoryList.append(item);

        return button;
    });

    return { items, filterButtons };
}

function createBookView(item, source, visualLayer, initialYawOffset, initiallyVisible = true) {
    const view = new View3D({
        width: BOOK_VIEW_INITIAL_SIZE,
        height: BOOK_VIEW_INITIAL_SIZE,
        environment: {
            skyColor: COLORS.deepIndigo,
            groundColor: COLORS.indigoPurple,
            intensity: 0.45,
        },
    });
    const keyLight = new DirectionalLight({ color: COLORS.white, intensity: 2.2 });
    keyLight.position.set(-6, 12, 8);
    keyLight.lookAt({ x: 0, y: 1, z: 0 });

    const purpleFillLight = new DirectionalLight({
        color: COLORS.neonPurple,
        intensity: 0.65,
    });
    purpleFillLight.position.set(6, 5, -6);
    purpleFillLight.lookAt({ x: 0, y: 0.9, z: 0 });
    view.root.addChild(keyLight, purpleFillLight);

    const model = new Model3D({ source, castShadow: false });
    const yawPivot = new Container3D();
    const pitchPivot = new Container3D();
    yawPivot.addChild(pitchPivot);
    pitchPivot.addChild(model);
    view.root.addChild(yawPivot);

    const bounds = model.getLocalBounds();
    if (!Number.isFinite(bounds.height) || bounds.height <= 0) {
        throw new Error(`Book model "${item.book.modelSrc}" has invalid bounds.`);
    }

    const modelScale = BOOK_TARGET_HEIGHT / bounds.height;
    const center = bounds.getCenter();
    model.scale.set(modelScale);
    model.position.set(
        -center.x * modelScale,
        -center.y * modelScale,
        -center.z * modelScale,
    );

    const modelRadius =
        (Math.sqrt(bounds.width ** 2 + bounds.height ** 2 + bounds.depth ** 2) * modelScale) / 2;
    const fitCamera = () => {
        const halfVerticalFov = (view.camera.fov * Math.PI) / 360;
        const aspectRatio = view.width / view.height;
        const halfHorizontalFov = Math.atan(Math.tan(halfVerticalFov) * aspectRatio);
        const limitingHalfFov = Math.min(halfVerticalFov, halfHorizontalFov);
        const cameraDistance =
            (modelRadius / Math.sin(limitingHalfFov)) * BOOK_CAMERA_MARGIN;

        view.camera.position.set(0, 0, cameraDistance);
        view.camera.lookAt({ x: 0, y: 0, z: 0 });
    };
    fitCamera();

    let activePointerId = null;
    let previousPointerX = 0;
    let pointerStartX = 0;
    let pointerStartY = 0;
    let wasDragged = false;
    let rotationY = BOOK_DEFAULT_YAW + initialYawOffset;
    let currentIdleYawSpeed = 0;
    view.visible = initiallyVisible;
    pitchPivot.rotation.set(BOOK_DEFAULT_PITCH, 0, 0);
    yawPivot.rotation.set(0, rotationY, 0);

    item.viewer.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;

        activePointerId = event.pointerId;
        pointerStartX = event.clientX;
        pointerStartY = event.clientY;
        previousPointerX = event.clientX;
        wasDragged = false;
        item.viewer.setPointerCapture(event.pointerId);
    });

    item.viewer.addEventListener('pointermove', (event) => {
        if (event.pointerId !== activePointerId) return;

        if (
            Math.hypot(event.clientX - pointerStartX, event.clientY - pointerStartY) >
            BOOK_CLICK_DRAG_THRESHOLD
        ) {
            wasDragged = true;
        }
        rotationY += (event.clientX - previousPointerX) * BOOK_DRAG_SENSITIVITY;
        previousPointerX = event.clientX;
        yawPivot.rotation.set(0, rotationY, 0);
    });
    item.viewer.addEventListener('click', () => {
        if (wasDragged) {
            wasDragged = false;
            return;
        }
        item.onOpen?.();
    });

    const stopDragging = (event) => {
        if (event.pointerId === activePointerId) activePointerId = null;
    };

    item.viewer.addEventListener('pointerup', stopDragging);
    item.viewer.addEventListener('pointercancel', stopDragging);
    item.viewer.addEventListener('lostpointercapture', stopDragging);

    item.updateRotation = (ticker) => {
        const targetSpeed = activePointerId === null ? BOOK_IDLE_YAW_SPEED : 0;
        const easing = 1 - Math.exp(-ticker.deltaMS / BOOK_ROTATION_EASE_MS);
        currentIdleYawSpeed += (targetSpeed - currentIdleYawSpeed) * easing;

        if (activePointerId !== null) return;

        rotationY += currentIdleYawSpeed * (ticker.deltaMS / 1000);
        yawPivot.rotation.set(0, rotationY, 0);
    };

    item.view = view;
    item.fitCamera = fitCamera;
    item.source = source;
    item.initialYawOffset = initialYawOffset;
    visualLayer.addChild(view);
}

async function startPixi() {
    const catalog = renderCatalog(books);
    const pageSections = Array.from(
        document.querySelectorAll('main > section[data-scroll-section]'),
    );
    const configuredSectionRanges = Object.entries(SECTION_PROGRESS_RANGES);
    if (pageSections.length !== configuredSectionRanges.length) {
        throw new Error('The configured scroll ranges must match the page sections.');
    }
    for (let index = 0; index < pageSections.length; index += 1) {
        if (pageSections[index].id !== configuredSectionRanges[index][0]) {
            throw new Error('Page sections must match the configured scroll range order.');
        }
    }

    let smoothedScrollProgress = 0;

    const navLinks = Array.from(document.querySelectorAll('.site-nav__list a[href^="#"]'));
    const updateCurrentNavLink = (sectionId) => {
        for (const link of navLinks) {
            const isCurrent = link.hash === `#${sectionId}`;
            if (isCurrent) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        }
    };
    on('section:change', updateCurrentNavLink);
    updateCurrentNavLink(currentSectionId);

    const getSectionProgressRanges = (maximumScroll) => {
        const boundaryProgress = new Map();
        for (const section of pageSections) {
            const sectionDocumentTop = section.getBoundingClientRect().top + window.scrollY;
            const boundaryScrollY =
                sectionDocumentTop - window.innerHeight * SECTION_RANGE_VIEWPORT_FRACTION;
            boundaryProgress.set(
                section.id,
                Math.min(Math.max(boundaryScrollY / maximumScroll, 0), 1),
            );
        }

        return configuredSectionRanges.map(([sectionId, range]) => {
            const start =
                range.start === undefined ? boundaryProgress.get(range.startAt) : range.start;
            const end =
                range.end === undefined ? boundaryProgress.get(range.endAt) : range.end;
            if (!Number.isFinite(start) || !Number.isFinite(end)) {
                throw new Error(`The progress range for "${sectionId}" is incomplete.`);
            }
            return { sectionId, start, end };
        });
    };

    const updateNativeScrollState = () => {
        const maximumScroll = document.documentElement.scrollHeight - window.innerHeight;
        const progress =
            maximumScroll > 0 ? Math.min(Math.max(window.scrollY / maximumScroll, 0), 1) : 0;
        if (maximumScroll <= 0) {
            setScrollState(progress, pageSections[0].id);
            return;
        }

        const ranges = getSectionProgressRanges(maximumScroll);
        let currentSectionId;
        for (let index = 0; index < ranges.length; index += 1) {
            const range = ranges[index];
            const isLastRange = index === ranges.length - 1;
            if (
                progress >= range.start &&
                (progress < range.end || (isLastRange && progress <= range.end))
            ) {
                currentSectionId = range.sectionId;
                break;
            }
        }
        if (!currentSectionId) {
            throw new Error(`Scroll progress ${progress} is outside the configured section ranges.`);
        }

        setScrollState(progress, currentSectionId);
    };

    window.addEventListener('scroll', updateNativeScrollState, { passive: true });
    window.addEventListener('resize', updateNativeScrollState);
    updateNativeScrollState();

    const app = new Application();

    await app.init({
        resizeTo: window,
        background: COLORS.nearBlack,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, APP_MAX_RESOLUTION),
    });

    const canvasHost = requireElement('#pixi-background', HTMLElement);
    canvasHost.appendChild(app.canvas);

    const bookPopupViewer = requireElement('#book-popup-viewer', HTMLElement);
    const popupApp = new Application();
    await popupApp.init({
        width: BOOK_VIEW_INITIAL_SIZE,
        height: BOOK_VIEW_INITIAL_SIZE,
        backgroundAlpha: 0,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, APP_MAX_RESOLUTION),
        autoStart: false,
    });
    bookPopupViewer.appendChild(popupApp.canvas);

    const popupVisualLayer = new Container();
    const popupPixelation = new PixelateFilter(PIXELATION_SIZE);
    popupPixelation.resolution = 'inherit';
    popupVisualLayer.filters = [popupPixelation];
    popupVisualLayer.filterArea = popupApp.screen;
    popupApp.stage.addChild(popupVisualLayer);
    let popupMagicBottomSprite = null;
    try {
        const popupMagicBottomTexture = await Assets.load({
            src: magicBottomVideoUrl,
            data: {
                autoPlay: true,
                loop: true,
                muted: true,
                preload: true,
            },
        });
        if (!popupMagicBottomTexture) {
            throw new Error('The popup magic-bottom video asset did not load.');
        }
        popupMagicBottomSprite = new Sprite(popupMagicBottomTexture);
        popupMagicBottomSprite.blendMode = 'screen';
        popupMagicBottomSprite.alpha = POPUP_MAGIC_BOTTOM_ALPHA;
        popupVisualLayer.addChildAt(popupMagicBottomSprite, 0);
        popupMagicBottomSprite.position.set(0, 0);
        popupMagicBottomSprite.width = popupApp.screen.width;
        popupMagicBottomSprite.height = popupApp.screen.height;
    } catch (error) {
        console.error(
            'The popup magic-bottom video could not be loaded or decoded; continuing without this background.',
            error,
        );
    }
    popupApp.renderer.on('resize', () => {
        popupVisualLayer.filterArea = popupApp.screen;
        if (popupMagicBottomSprite) {
            popupMagicBottomSprite.position.set(0, 0);
            popupMagicBottomSprite.width = popupApp.screen.width;
            popupMagicBottomSprite.height = popupApp.screen.height;
        }
    });

    const visualLayer = new Container();
    const background = new Graphics();
    visualLayer.addChild(background);

    const towerView = new View3D({
        autoResize: true,
        environment: {
            skyColor: COLORS.deepIndigo,
            groundColor: COLORS.indigoPurple,
            intensity: 1,
        },
    });

    const pixelation = new PixelateFilter(PIXELATION_SIZE);
    pixelation.resolution = 'inherit';
    const bloom = new AdvancedBloomFilter(1,1,2);
    bloom.resolution = 'inherit';
    visualLayer.filters = [bloom, pixelation];
    visualLayer.filterArea = app.screen;
    visualLayer.addChild(towerView);
    app.stage.addChild(visualLayer);

    let magicSidesSprite = null;
    let magicBottomSprite = null;
    const layoutMagicOverlays = () => {
        for (const sprite of [magicSidesSprite, magicBottomSprite]) {
            if (!sprite) continue;
            sprite.position.set(0, 0);
            sprite.width = app.screen.width;
            sprite.height = app.screen.height;
        }
    };

    const resizeVisualLayer = () => {
        const width = app.screen.width;
        const height = app.screen.height;
        const backgroundGradient = new FillGradient({
            start: { x: 0.5, y: 0 },
            end: { x: 0.5, y: 1.4 },
            colorStops: PAGE_GRADIENT_STOPS,
        });

        background.clear().rect(0, 0, width, height).fill(backgroundGradient);
        visualLayer.filterArea = app.screen;
        layoutMagicOverlays();
    };

    resizeVisualLayer();
    app.renderer.on('resize', resizeVisualLayer);

    const sunlight = new DirectionalLight({ color: COLORS.neonPurple, intensity: 2.5 });
    sunlight.position.set(-6, 12, 8);
    sunlight.lookAt({ x: 0, y: 5, z: 0 });
    towerView.root.addChild(sunlight);

    const towerSource = await Assets.load(towerModelUrl);
    if (!towerSource) {
        throw new Error('The wizard tower asset loaded without a model source.');
    }

    const tower = new Model3D({ source: towerSource, castShadow: false });
    const towerPivot = new Container3D();
    towerPivot.addChild(tower);
    towerView.root.addChild(towerPivot);

    let targetTowerYaw = 0;
    let targetTowerHorizontalOffset = 0;
    let targetTowerVerticalOffset = 0;
    let towerYaw = 0;
    let towerHorizontalOffset = 0;
    let towerVerticalOffset = 0;
    let towerBaseX = 0;

    const resetTowerMotion = () => {
        targetTowerYaw = 0;
        targetTowerHorizontalOffset = 0;
        targetTowerVerticalOffset = 0;
    };

    window.addEventListener('pointermove', (event) => {
        if (event.target instanceof Element && event.target.closest('[data-model-view]')) {
            resetTowerMotion();
            return;
        }

        if (event.pointerType === 'touch') {
            resetTowerMotion();
            return;
        }

        const horizontalPosition = (event.clientX / window.innerWidth) * 2 - 1;
        const verticalPosition = (event.clientY / window.innerHeight) * 2 - 1;
        targetTowerYaw = horizontalPosition * TOWER_MAX_YAW;
        targetTowerHorizontalOffset = -horizontalPosition * TOWER_MAX_HORIZONTAL_OFFSET;
        targetTowerVerticalOffset = verticalPosition * TOWER_MAX_VERTICAL_OFFSET;
    });

    const bounds = tower.getLocalBounds();
    if (!Number.isFinite(bounds.height) || bounds.height <= 0) {
        throw new Error('The wizard tower model has invalid bounds.');
    }

    const modelScale = TOWER_TARGET_HEIGHT / bounds.height;
    const center = bounds.getCenter();
    tower.scale.set(modelScale);
    tower.position.set(
        -center.x * modelScale,
        -bounds.min.y * modelScale,
        -center.z * modelScale,
    );

    const targetY = TOWER_TARGET_HEIGHT * 0.5;
    const halfFov = (towerView.camera.fov * Math.PI) / 360;
    const cameraDistance =
        TOWER_TARGET_HEIGHT / (2 * Math.tan(halfFov) * TOWER_CAMERA_FIT_MARGIN);
    const topCameraDistance = cameraDistance * TOWER_TOP_CAMERA_DISTANCE_FACTOR;
    const topTargetY = TOWER_TARGET_HEIGHT * TOWER_TOP_TARGET_FACTOR;

    const layoutTower = (scrollProgress) => {
        const currentCameraDistance =
            topCameraDistance + (cameraDistance - topCameraDistance) * scrollProgress;
        const currentTargetY = topTargetY + (targetY - topTargetY) * scrollProgress;
        const visibleHeight = 2 * currentCameraDistance * Math.tan(halfFov);
        const visibleWidth = visibleHeight * (app.screen.width / app.screen.height);

        towerBaseX = visibleWidth * TOWER_BASE_X_FACTOR;
        const landingOffset =
            currentSectionId === SECTION_IDS.LANDING ? TOWER_LANDING_Y_OFFSET : 0;
        towerPivot.position.set(
            towerBaseX + towerHorizontalOffset,
            landingOffset + towerVerticalOffset,
            0,
        );
        towerView.camera.position.set(0, currentTargetY, currentCameraDistance);
        towerView.camera.lookAt({ x: 0, y: currentTargetY, z: 0 });
    };

    const bookSources = await Promise.all(
        catalog.items.map(({ book }) => Assets.load(getBookModelUrl(book.modelSrc))),
    );
    const phaseStep = (Math.PI * 2) / catalog.items.length;
    catalog.items.forEach((item, index) => {
        const phaseJitter =
            (Math.random() - 0.5) * phaseStep * BOOK_PHASE_JITTER_FRACTION;
        const initialYawOffset = phaseStep * index + phaseJitter;
        createBookView(item, bookSources[index], visualLayer, initialYawOffset);
    });

    try {
        const magicSidesTexture = await Assets.load({
            src: magicSidesVideoUrl,
            data: {
                autoPlay: true,
                loop: true,
                muted: true,
                preload: true,
            },
        });
        if (!magicSidesTexture) {
            throw new Error('The magic-sides video asset did not load.');
        }

        magicSidesSprite = new Sprite(magicSidesTexture);
        magicSidesSprite.blendMode = 'screen';
        magicSidesSprite.alpha = MAGIC_OVERLAY_ALPHA;
        visualLayer.addChild(magicSidesSprite);
        layoutMagicOverlays();
    } catch (error) {
        console.error(
            'The magic-sides video could not be loaded or decoded; continuing without this overlay.',
            error,
        );
    }

    try {
        const magicBottomTexture = await Assets.load({
            src: magicBottomVideoUrl,
            data: {
                autoPlay: true,
                loop: true,
                muted: true,
                preload: true,
            },
        });
        if (!magicBottomTexture) {
            throw new Error('The magic-bottom video asset did not load.');
        }

        magicBottomSprite = new Sprite(magicBottomTexture);
        magicBottomSprite.blendMode = 'screen';
        magicBottomSprite.alpha = 0;
        visualLayer.addChildAt(
            magicBottomSprite,
            visualLayer.getChildIndex(towerView) + 1,
        );
        layoutMagicOverlays();
    } catch (error) {
        console.error(
            'The magic-bottom video could not be loaded or decoded; continuing without this overlay.',
            error,
        );
    }

    const bookDialog = requireElement('#book-dialog', HTMLDialogElement);
    const bookPopupContent = requireElement('#book-popup-content', HTMLElement);
    const bookPopupTitle = requireElement('#book-popup-title', HTMLElement);
    const bookPopupCategory = requireElement('#book-popup-category', HTMLElement);
    const bookPopupDescription = requireElement('#book-popup-description', HTMLElement);
    const bookPopupDetails = requireElement('#book-popup-details', HTMLElement);
    const borrowLoading = requireElement('#borrow-loading', HTMLElement);
    const borrowStatus = requireElement('#borrow-status', HTMLElement);
    const borrowButton = requireElement('#borrow-button', HTMLButtonElement);
    const crystalDialog = requireElement('#crystal-dialog', HTMLDialogElement);
    const crystalDialogTitle = requireElement('#crystal-dialog-title', HTMLElement);
    const crystalDialogMessage = requireElement('#crystal-dialog-message', HTMLElement);
    const crystalDialogConfirm = requireElement('#crystal-dialog-confirm', HTMLButtonElement);
    const applicationForm = requireElement('.application-form', HTMLFormElement);
    const applicantName = requireElement('#applicant-name', HTMLInputElement);
    const applicantEmail = requireElement('#applicant-email', HTMLInputElement);
    const applicantAspirations = requireElement('#applicant-aspirations', HTMLTextAreaElement);
    const applicantNameError = requireElement('#applicant-name-error', HTMLElement);
    const applicantEmailRequiredError = requireElement('#applicant-email-required-error', HTMLElement);
    const applicantEmailInvalidError = requireElement('#applicant-email-invalid-error', HTMLElement);
    const applicantAspirationsError = requireElement('#applicant-aspirations-error', HTMLElement);
    const popupViews = new Map();
    let activePopupView = null;
    let borrowTimeout = null;

    const raiseCursorSparkles = () => {
        const cursorSparkles = document.querySelector('#cursor-sparkles');
        if (
            !(cursorSparkles instanceof HTMLElement) ||
            typeof cursorSparkles.showPopover !== 'function'
        ) {
            return;
        }
        if (cursorSparkles.matches(':popover-open')) {
            cursorSparkles.hidePopover();
        }
        cursorSparkles.showPopover();
    };

    const layoutViewToSlot = (viewer, view, fitCamera, shouldBeVisible) => {
        const rect = viewer.getBoundingClientRect();
        const inViewport =
            rect.bottom > 0 &&
            rect.top < app.screen.height &&
            rect.right > 0 &&
            rect.left < app.screen.width;
        const visible = shouldBeVisible && rect.width > 0 && rect.height > 0 && inViewport;
        view.visible = visible;

        if (!visible) return;

        view.position.set(rect.left, rect.top);
        if (
            Math.abs(view.width - rect.width) > 0.5 ||
            Math.abs(view.height - rect.height) > 0.5
        ) {
            view.setSize(rect.width, rect.height);
            fitCamera();
        }
    };

    const getPopupView = (catalogItem) => {
        let popupItem = popupViews.get(catalogItem.book.id);
        if (popupItem) return popupItem;

        popupItem = {
            book: catalogItem.book,
            viewer: bookPopupViewer,
            view: null,
            fitCamera: null,
            updateRotation: null,
            source: catalogItem.source,
            initialYawOffset: catalogItem.initialYawOffset,
            catalogItem,
        };
        createBookView(
            popupItem,
            catalogItem.source,
            popupVisualLayer,
            catalogItem.initialYawOffset,
            false,
        );
        popupViews.set(catalogItem.book.id, popupItem);
        return popupItem;
    };

    const layoutPopupView = (popupItem, shouldBeVisible) => {
        const rect = bookPopupViewer.getBoundingClientRect();
        const inViewport = rect.bottom > 0 && rect.top < window.innerHeight;
        const visible =
            shouldBeVisible && rect.width > 0 && rect.height > 0 && inViewport;
        popupItem.view.visible = visible;

        if (!visible) return;

        if (
            Math.abs(popupApp.screen.width - rect.width) > 0.5 ||
            Math.abs(popupApp.screen.height - rect.height) > 0.5
        ) {
            popupApp.renderer.resize(rect.width, rect.height);
        }

        popupItem.view.position.set(0, 0);
        if (
            Math.abs(popupItem.view.width - rect.width) > 0.5 ||
            Math.abs(popupItem.view.height - rect.height) > 0.5
        ) {
            popupItem.view.setSize(rect.width, rect.height);
            popupItem.fitCamera();
        }
        popupApp.render();
    };

    const layoutBookViews = () => {
        for (const item of catalog.items) {
            layoutViewToSlot(item.viewer, item.view, item.fitCamera, !item.card.hidden);
        }

        for (const popupItem of popupViews.values()) {
            const shouldBeVisible =
                activePopupView === popupItem &&
                bookDialog.open &&
                borrowLoading.hidden;
            layoutPopupView(popupItem, shouldBeVisible);
        }
    };

    const showConfirmation = (variant) => {
        const copy = {
            application: {
                title: 'Application sent',
                message: "Your application is on its way to Greg's crystal ball.",
                buttonLabel: 'Close',
            },
            borrow: {
                title: 'Borrow confirmed',
                message: 'The book is prepared for delivery.',
                buttonLabel: 'Close',
            },
        }[variant];

        crystalDialogTitle.textContent = copy.title;
        crystalDialogMessage.textContent = copy.message;
        crystalDialogConfirm.textContent = copy.buttonLabel;
        crystalDialog.showModal();
        raiseCursorSparkles();
    };

    const openBook = (item) => {
        activePopupView = getPopupView(item);
        bookPopupTitle.textContent = item.book.title;
        bookPopupCategory.textContent = item.book.category;
        bookPopupDescription.textContent = item.book.description;
        bookPopupDetails.textContent = item.book.details;
        bookPopupViewer.setAttribute('aria-label', `Interactive 3D model of ${item.book.title}`);
        bookPopupContent.hidden = false;
        borrowLoading.hidden = true;
        bookDialog.showModal();
        raiseCursorSparkles();
        layoutBookViews();
    };

    const startBorrowSequence = () => {
        if (borrowMessages.length === 0) {
            throw new Error('The borrow sequence requires at least one status message.');
        }

        bookPopupContent.hidden = true;
        borrowLoading.hidden = false;
        if (activePopupView) activePopupView.view.visible = false;

        // [[TEXT: crystal-ball-loading-title | book borrow loading state | supply title]]
        const sequenceStartedAt = performance.now();
        let messageIndex = 0;
        const showNextMessage = () => {
            borrowStatus.textContent = borrowMessages[messageIndex];
            messageIndex += 1;

            if (messageIndex < borrowMessages.length) {
                borrowTimeout = window.setTimeout(showNextMessage, BORROW_STEP_MS);
                return;
            }

            const remainingDuration = Math.max(
                0,
                BORROW_TOTAL_MS - (performance.now() - sequenceStartedAt),
            );
            borrowTimeout = window.setTimeout(() => {
                borrowTimeout = null;
                bookDialog.close();
                showConfirmation('borrow');
            }, remainingDuration);
        };

        showNextMessage();
    };

    const closeOnBackdrop = (dialog) => {
        dialog.addEventListener('click', (event) => {
            if (event.target === dialog) dialog.close();
        });
        const closeButton = dialog.querySelector('[data-close-dialog]');
        if (!(closeButton instanceof HTMLButtonElement)) {
            throw new Error(`Dialog "${dialog.id}" is missing its close button.`);
        }
        closeButton.addEventListener('click', () => dialog.close());
    };

    closeOnBackdrop(bookDialog);
    closeOnBackdrop(crystalDialog);

    bookDialog.addEventListener('close', () => {
        if (borrowTimeout !== null) {
            window.clearTimeout(borrowTimeout);
            borrowTimeout = null;
        }
        if (activePopupView) activePopupView.view.visible = false;
        activePopupView = null;
        bookPopupContent.hidden = false;
        borrowLoading.hidden = true;
        borrowStatus.textContent = '';
        layoutBookViews();
    });

    catalog.items.forEach((item) => {
        item.onOpen = () => openBook(item);
        item.openButton.addEventListener('click', () => openBook(item));
        item.card.addEventListener('click', (event) => {
            if (event.target instanceof Element && event.target.closest('button')) return;
            if (item.viewer.contains(event.target)) return;
            openBook(item);
        });
    });
    borrowButton.addEventListener('click', startBorrowSequence);
    crystalDialogConfirm.addEventListener('click', () => crystalDialog.close());

    const setErrorVisible = (element, visible) => {
        element.hidden = !visible;
    };

    applicationForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const nameIsMissing = applicantName.value.trim() === '';
        const emailValue = applicantEmail.value.trim();
        const emailIsMissing = emailValue === '';
        const emailIsInvalid = !emailIsMissing && !EMAIL_PATTERN.test(emailValue);
        const aspirationsAreMissing = applicantAspirations.value.trim() === '';

        setErrorVisible(applicantNameError, nameIsMissing);
        setErrorVisible(applicantEmailRequiredError, emailIsMissing);
        setErrorVisible(applicantEmailInvalidError, emailIsInvalid);
        setErrorVisible(applicantAspirationsError, aspirationsAreMissing);

        if (nameIsMissing) {
            applicantName.focus();
            return;
        }
        if (emailIsMissing || emailIsInvalid) {
            applicantEmail.focus();
            return;
        }
        if (aspirationsAreMissing) {
            applicantAspirations.focus();
            return;
        }

        applicationForm.reset();
        showConfirmation('application');
    });

    catalog.filterButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const category = button.dataset.categoryFilter;

            catalog.filterButtons.forEach((filterButton) => {
                filterButton.setAttribute('aria-pressed', String(filterButton === button));
            });
            catalog.items.forEach((item) => {
                item.card.hidden = category !== '*' && item.book.category !== category;
            });
            layoutBookViews();
        });
    });

    window.addEventListener('pointerleave', resetTowerMotion);
    window.addEventListener('blur', resetTowerMotion);
    smoothedScrollProgress = scrollProgress;
    layoutTower(smoothedScrollProgress);
    layoutBookViews();
    app.renderer.on('resize', () => {
        layoutTower(smoothedScrollProgress);
        layoutBookViews();
    });

    let magicBottomTargetAlpha = 0;
    let magicBottomFadeStartAlpha = 0;
    let magicBottomFadeElapsedMs = MAGIC_BOTTOM_FADE_DURATION_MS;

    app.ticker.add((ticker) => {
        if (magicBottomSprite) {
            const targetAlpha =
                currentSectionId === SECTION_IDS.LIBRARY ? MAGIC_OVERLAY_ALPHA : 0;
            if (targetAlpha !== magicBottomTargetAlpha) {
                magicBottomTargetAlpha = targetAlpha;
                magicBottomFadeStartAlpha = magicBottomSprite.alpha;
                magicBottomFadeElapsedMs = 0;
            }

            if (magicBottomFadeElapsedMs < MAGIC_BOTTOM_FADE_DURATION_MS) {
                magicBottomFadeElapsedMs = Math.min(
                    magicBottomFadeElapsedMs + ticker.deltaMS,
                    MAGIC_BOTTOM_FADE_DURATION_MS,
                );
                const progress =
                    magicBottomFadeElapsedMs / MAGIC_BOTTOM_FADE_DURATION_MS;
                const easedProgress = progress * progress * (3 - 2 * progress);
                magicBottomSprite.alpha =
                    magicBottomFadeStartAlpha +
                    (magicBottomTargetAlpha - magicBottomFadeStartAlpha) * easedProgress;
            }

            if (magicSidesSprite) {
                magicSidesSprite.alpha = MAGIC_OVERLAY_ALPHA - magicBottomSprite.alpha;
            }
        }

        const scrollEase = 1 - Math.pow(1 - SCROLL_LERP_FACTOR, ticker.deltaTime);
        smoothedScrollProgress +=
            (scrollProgress - smoothedScrollProgress) * scrollEase;
        layoutTower(smoothedScrollProgress);

        const ease = 1 - Math.exp(-ticker.deltaMS / TOWER_TILT_EASE_MS);
        towerYaw += (targetTowerYaw - towerYaw) * ease;
        towerHorizontalOffset += (targetTowerHorizontalOffset - towerHorizontalOffset) * ease;
        towerVerticalOffset += (targetTowerVerticalOffset - towerVerticalOffset) * ease;
        towerPivot.rotation.set(0, towerYaw, 0);
        const landingOffset =
            currentSectionId === SECTION_IDS.LANDING ? TOWER_LANDING_Y_OFFSET : 0;
        towerPivot.position.set(
            towerBaseX + towerHorizontalOffset,
            landingOffset + towerVerticalOffset,
            0,
        );
        catalog.items.forEach((item) => item.updateRotation(ticker));
        if (activePopupView && bookDialog.open && borrowLoading.hidden) {
            activePopupView.updateRotation(ticker);
        }
        layoutBookViews();
    });
}

startPixi().catch((error) => {
    console.error('PixiJS application failed to initialize:', error);
});
