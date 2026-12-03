import { Application, Assets, Container, FillGradient, Graphics } from 'pixi.js';
import { PixelateFilter } from 'pixi-filters';
import { Container3D, DirectionalLight, Model3D, View3D } from '@pixi/3d';
import books from './books.json';

const canvasHost = document.querySelector('#pixi-background');

if (!(canvasHost instanceof HTMLElement)) {
    throw new Error('Pixi canvas host "#pixi-background" was not found.');
}

function renderCatalog(bookData) {
    const productGrid = document.querySelector('.product-grid');
    const categoryList = document.querySelector('.category-list');

    if (!(productGrid instanceof HTMLElement)) {
        throw new Error('Product grid ".product-grid" was not found.');
    }
    if (!(categoryList instanceof HTMLElement)) {
        throw new Error('Category list ".category-list" was not found.');
    }

    const items = bookData.map((book) => {
        const card = document.createElement('article');
        card.className = 'product-card';
        card.dataset.bookId = book.id;
        card.dataset.category = book.category;

        const viewer = document.createElement('div');
        viewer.className = 'product-card__viewer';
        viewer.dataset.modelView = '';
        viewer.setAttribute('role', 'img');
        viewer.setAttribute('aria-label', `3D view of ${book.title}. Drag to rotate.`);

        const details = document.createElement('div');
        details.className = 'product-card__details';

        const description = document.createElement('div');
        const title = document.createElement('h3');
        title.textContent = book.title;
        const summary = document.createElement('p');
        summary.textContent = book.description;
        description.append(title, summary);

        const price = document.createElement('p');
        price.className = 'product-card__price';
        price.textContent = book.price === null ? 'Price: TBD' : `Price: ${book.price}`;
        details.append(description, price);
        card.append(viewer, details);

        return { book, card, viewer, view: null };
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

function createBookView(item, source, visualLayer, initialYawOffset) {
    const view = new View3D({
        width: 256,
        height: 256,
        environment: {
            skyColor: 0x524A72,
            groundColor: 0x30283F,
            intensity: 0.45,
        },
    });
    const keyLight = new DirectionalLight({ color: 0xF2ECFF, intensity: 2.2 });
    keyLight.position.set(-6, 12, 8);
    keyLight.lookAt({ x: 0, y: 1, z: 0 });

    const purpleFillLight = new DirectionalLight({ color: 0x9B6BFF, intensity: 0.65 });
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

    const targetHeight = 1.8;
    const modelScale = targetHeight / bounds.height;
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
        const cameraDistance = (modelRadius / Math.sin(limitingHalfFov)) * 1.09;

        view.camera.position.set(0, 0, cameraDistance);
        view.camera.lookAt({ x: 0, y: 0, z: 0 });
    };
    fitCamera();

    let activePointerId = null;
    let previousPointerX = 0;
    const defaultBookPitch = 1;
    const defaultBookYaw = 0.2;
    const idleYawSpeed = 0.2;
    const rotationEaseMilliseconds = 600;
    const rotationX = defaultBookPitch;
    let rotationY = defaultBookYaw + initialYawOffset;
    let currentIdleYawSpeed = 0;
    pitchPivot.rotation.set(rotationX, 0, 0);
    yawPivot.rotation.set(0, rotationY, 0);

    item.viewer.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;

        activePointerId = event.pointerId;
        previousPointerX = event.clientX;
        item.viewer.setPointerCapture(event.pointerId);
    });

    item.viewer.addEventListener('pointermove', (event) => {
        if (event.pointerId !== activePointerId) return;

        rotationY += (event.clientX - previousPointerX) * 0.01;
        previousPointerX = event.clientX;
        yawPivot.rotation.set(0, rotationY, 0);
    });

    const stopDragging = (event) => {
        if (event.pointerId === activePointerId) activePointerId = null;
    };

    item.viewer.addEventListener('pointerup', stopDragging);
    item.viewer.addEventListener('pointercancel', stopDragging);
    item.viewer.addEventListener('lostpointercapture', stopDragging);

    item.updateRotation = (ticker) => {
        const targetSpeed = activePointerId === null ? idleYawSpeed : 0;
        const easing = 1 - Math.exp(-ticker.deltaMS / rotationEaseMilliseconds);
        currentIdleYawSpeed += (targetSpeed - currentIdleYawSpeed) * easing;

        if (activePointerId !== null) return;

        rotationY += currentIdleYawSpeed * (ticker.deltaMS / 1000);
        yawPivot.rotation.set(0, rotationY, 0);
    };

    item.view = view;
    item.fitCamera = fitCamera;
    visualLayer.addChild(view);
}

async function startPixi() {
    const catalog = renderCatalog(books);
    const app = new Application();

    await app.init({
        resizeTo: window,
        background: '#080808',
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
    });

    canvasHost.appendChild(app.canvas);

    const visualLayer = new Container();
    const background = new Graphics();
    visualLayer.addChild(background);

    const view = new View3D({
        autoResize: true,
        environment: {
            skyColor: 0x001566,
            groundColor: 0x303770,
            intensity: 1,
        },
    });

    const pixelation = new PixelateFilter(4);
    pixelation.resolution = 'inherit';
    visualLayer.filters = [pixelation];
    visualLayer.filterArea = app.screen;
    visualLayer.addChild(view);
    app.stage.addChild(visualLayer);

    const resizeVisualLayer = () => {
        const width = app.screen.width;
        const height = app.screen.height;
        const backgroundGradient = new FillGradient({
            start: { x: 0.5, y: 0 },
            end: { x: 0.5, y: 1.4},
            colorStops: [
                { offset: 0, color: 0x020024 },
                { offset: 0.25, color: 0x020024 },
                { offset: 0.66, color: 0x2c0979 },
                { offset: 1, color: 0xc800ff },
            ],
        });

        background.clear().rect(0, 0, width, height).fill(backgroundGradient);
        visualLayer.filterArea = app.screen;
    };

    resizeVisualLayer();
    app.renderer.on('resize', resizeVisualLayer);

    const sunlight = new DirectionalLight({ color: 0xE100FF, intensity: 2.5 });
    sunlight.position.set(-6, 12, 8);
    sunlight.lookAt({ x: 0, y: 5, z: 0 });
    view.root.addChild(sunlight);

    const towerSource = await Assets.load('/3d/wizards_tower.glb');
    if (!towerSource) {
        throw new Error('The wizard tower asset loaded without a model source.');
    }

    const tower = new Model3D({ source: towerSource, castShadow: false });
    const towerPivot = new Container3D();
    towerPivot.addChild(tower);
    view.root.addChild(towerPivot);

    const maxTowerYaw = 0.16;
    const maxTowerHorizontalOffset = 0.3;
    const maxTowerVerticalOffset = 0.2;
    const tiltEaseMilliseconds = 220;
    let targetTowerYaw = 0;
    let targetTowerHorizontalOffset = 0;
    let targetTowerVerticalOffset = 0;
    let towerYaw = 0;
    let towerHorizontalOffset = 0;
    let towerVerticalOffset = 0;
    let towerBaseX = 0;

    window.addEventListener('pointermove', (event) => {
        if (event.target instanceof Element && event.target.closest('[data-model-view]')) {
            resetTowerMotion();
            return;
        }

        if (event.pointerType === 'touch') {
            targetTowerYaw = 0;
            targetTowerHorizontalOffset = 0;
            targetTowerVerticalOffset = 0;
            return;
        }

        const horizontalPosition = (event.clientX / window.innerWidth) * 2 - 1;
        const verticalPosition = (event.clientY / window.innerHeight) * 2 - 1;
        targetTowerYaw = horizontalPosition * maxTowerYaw;
        targetTowerHorizontalOffset = -horizontalPosition * maxTowerHorizontalOffset;
        targetTowerVerticalOffset = verticalPosition * maxTowerVerticalOffset;
    });

    const resetTowerMotion = () => {
        targetTowerYaw = 0;
        targetTowerHorizontalOffset = 0;
        targetTowerVerticalOffset = 0;
    };

    const bookSources = await Promise.all(
        catalog.items.map(({ book }) => Assets.load(book.modelSrc)),
    );
    const phaseStep = (Math.PI * 2) / catalog.items.length;
    catalog.items.forEach((item, index) => {
        const phaseJitter = (Math.random() - 0.5) * phaseStep * 0.5;
        const initialYawOffset = phaseStep * index + phaseJitter;
        createBookView(item, bookSources[index], visualLayer, initialYawOffset);
    });

    window.addEventListener('pointerleave', resetTowerMotion);
    window.addEventListener('blur', resetTowerMotion);

    const layoutBookViews = () => {
        const measuredItems = catalog.items.map((item) => ({
            item,
            rect: item.viewer.getBoundingClientRect(),
        }));

        for (const { item, rect } of measuredItems) {
            const inViewport =
                rect.bottom > 0 &&
                rect.top < app.screen.height &&
                rect.right > 0 &&
                rect.left < app.screen.width;
            const visible =
                rect.width > 0 && rect.height > 0 && inViewport && !item.card.hidden;
            item.view.visible = visible;

            if (!visible) continue;

            item.view.position.set(rect.left, rect.top);
            if (
                Math.abs(item.view.width - rect.width) > 0.5 ||
                Math.abs(item.view.height - rect.height) > 0.5
            ) {
                item.view.setSize(rect.width, rect.height);
                item.fitCamera();
            }
        }
    };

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

    layoutBookViews();

    app.ticker.add((ticker) => {
        const ease = 1 - Math.exp(-ticker.deltaMS / tiltEaseMilliseconds);
        towerYaw += (targetTowerYaw - towerYaw) * ease;
        towerHorizontalOffset += (targetTowerHorizontalOffset - towerHorizontalOffset) * ease;
        towerVerticalOffset += (targetTowerVerticalOffset - towerVerticalOffset) * ease;
        towerPivot.rotation.set(0, towerYaw, 0);
        towerPivot.position.set(towerBaseX + towerHorizontalOffset, towerVerticalOffset, 0);
        catalog.items.forEach((item) => item.updateRotation(ticker));
        layoutBookViews();
    });

    const bounds = tower.getLocalBounds();
    if (!Number.isFinite(bounds.height) || bounds.height <= 0) {
        throw new Error('The wizard tower model has invalid bounds.');
    }

    const targetHeight = 12;
    const modelScale = targetHeight / bounds.height;
    const center = bounds.getCenter();
    tower.scale.set(modelScale);
    tower.position.set(
        -center.x * modelScale,
        -bounds.min.y * modelScale,
        -center.z * modelScale,
    );

    const targetY = targetHeight * 0.5;
    const halfFov = (view.camera.fov * Math.PI) / 360;
    const cameraDistance = targetHeight / (2 * Math.tan(halfFov) * 1.2);
    const topCameraDistance = cameraDistance * 2;
    const topTargetY = targetHeight * 0.1;

    const layoutTower = () => {
        const maximumScroll = document.documentElement.scrollHeight - window.innerHeight;
        const scrollProgress =
            maximumScroll > 0 ? Math.min(Math.max(window.scrollY / maximumScroll, 0), 1) : 0;
        const currentCameraDistance =
            topCameraDistance + (cameraDistance - topCameraDistance) * scrollProgress;
        const currentTargetY = topTargetY + (targetY - topTargetY) * scrollProgress;
        const visibleHeight = 2 * currentCameraDistance * Math.tan(halfFov);
        const visibleWidth = visibleHeight * (app.screen.width / app.screen.height);

        towerBaseX = -visibleWidth * 0.10;
        towerPivot.position.set(towerBaseX + towerHorizontalOffset, towerVerticalOffset, 0);
        view.camera.position.set(0, currentTargetY, currentCameraDistance);
        view.camera.lookAt({ x: 0, y: currentTargetY, z: 0 });
    };

    layoutTower();
    app.renderer.on('resize', layoutTower);
    window.addEventListener('scroll', layoutTower, { passive: true });
}

startPixi().catch((error) => {
    console.error('PixiJS application failed to initialize:', error);
});
