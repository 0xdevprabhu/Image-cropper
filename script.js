/**
 * Image Cropper & Resizer Logic
 * Modular 'Lego block' structure
 */

// Global state and DOM elements (camelCase variables)
let cropperInstance = null;
let currentImageFile = null;
let originalImageRatio = 1;

// DOM Elements Initialization (Lego Block: Setup)
const domElements = {
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    moonIcon: document.getElementById('moonIcon'),
    sunIcon: document.getElementById('sunIcon'),
    
    uploadContainer: document.getElementById('uploadContainer'),
    fileInput: document.getElementById('fileInput'),
    browseBtn: document.getElementById('browseBtn'),
    
    editorContainer: document.getElementById('editorContainer'),
    imageElement: document.getElementById('imageElement'),
    loadingSpinner: document.getElementById('loadingSpinner'),
    
    originalDims: document.getElementById('originalDims'),
    croppedDims: document.getElementById('croppedDims'),
    clearBtn: document.getElementById('clearBtn'),
    
    aspectRatioSelect: document.getElementById('aspectRatioSelect'),
    rotateLeftBtn: document.getElementById('rotateLeftBtn'),
    rotateRightBtn: document.getElementById('rotateRightBtn'),
    flipHorBtn: document.getElementById('flipHorBtn'),
    flipVerBtn: document.getElementById('flipVerBtn'),
    zoomOutBtn: document.getElementById('zoomOutBtn'),
    zoomInBtn: document.getElementById('zoomInBtn'),
    zoomSlider: document.getElementById('zoomSlider'),
    
    outWidth: document.getElementById('outWidth'),
    outHeight: document.getElementById('outHeight'),
    lockAspectCheckbox: document.getElementById('lockAspectCheckbox'),
    
    formatSelect: document.getElementById('formatSelect'),
    qualityGroup: document.getElementById('qualityGroup'),
    qualitySlider: document.getElementById('qualitySlider'),
    qualityLabel: document.getElementById('qualityLabel'),
    
    resetBtn: document.getElementById('resetBtn'),
    cropDownloadBtn: document.getElementById('cropDownloadBtn'),
    toastContainer: document.getElementById('toastContainer')
};

// --- App Initialization ---
function initApp() {
    setupThemeToggle();
    setupEventListeners();
    checkSystemTheme();
}

// --- Theme Management ---
function setupThemeToggle() {
    domElements.themeToggleBtn.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
        updateThemeIcons();
    });
}

function checkSystemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
    }
    updateThemeIcons();
}

function updateThemeIcons() {
    const isDark = document.documentElement.classList.contains('dark');
    if (isDark) {
        domElements.moonIcon.classList.add('hidden-container');
        domElements.sunIcon.classList.remove('hidden-container');
    } else {
        domElements.moonIcon.classList.remove('hidden-container');
        domElements.sunIcon.classList.add('hidden-container');
    }
}

// --- Event Listeners Setup (Lego Block: Events) ---
function setupEventListeners() {
    // File Upload
    domElements.browseBtn.addEventListener('click', () => domElements.fileInput.click());
    domElements.fileInput.addEventListener('change', handleFileSelect);
    
    // Drag & Drop
    domElements.uploadContainer.addEventListener('dragover', (e) => {
        e.preventDefault();
        domElements.uploadContainer.classList.add('drag-over');
    });
    domElements.uploadContainer.addEventListener('dragleave', () => {
        domElements.uploadContainer.classList.remove('drag-over');
    });
    domElements.uploadContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        domElements.uploadContainer.classList.remove('drag-over');
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            processFile(e.dataTransfer.files[0]);
        }
    });

    // Controls
    domElements.clearBtn.addEventListener('click', resetWorkspace);
    domElements.aspectRatioSelect.addEventListener('change', (e) => {
        if (cropperInstance) cropperInstance.setAspectRatio(Number(e.target.value));
    });

    // Transforms
    domElements.rotateLeftBtn.addEventListener('click', () => cropperInstance && cropperInstance.rotate(-90));
    domElements.rotateRightBtn.addEventListener('click', () => cropperInstance && cropperInstance.rotate(90));
    
    let scaleX = 1;
    let scaleY = 1;
    domElements.flipHorBtn.addEventListener('click', () => {
        scaleX = scaleX === 1 ? -1 : 1;
        if (cropperInstance) cropperInstance.scaleX(scaleX);
    });
    domElements.flipVerBtn.addEventListener('click', () => {
        scaleY = scaleY === 1 ? -1 : 1;
        if (cropperInstance) cropperInstance.scaleY(scaleY);
    });

    // Zoom
    domElements.zoomInBtn.addEventListener('click', () => cropperInstance && cropperInstance.zoom(0.1));
    domElements.zoomOutBtn.addEventListener('click', () => cropperInstance && cropperInstance.zoom(-0.1));
    domElements.zoomSlider.addEventListener('input', (e) => {
        if (cropperInstance) cropperInstance.zoomTo(Number(e.target.value));
    });

    // Resize Locks
    domElements.outWidth.addEventListener('input', handleResizeWidthChange);
    domElements.outHeight.addEventListener('input', handleResizeHeightChange);

    // Format & Quality
    domElements.formatSelect.addEventListener('change', (e) => {
        if (e.target.value === 'image/jpeg' || e.target.value === 'image/webp') {
            domElements.qualityGroup.classList.remove('hidden-container');
        } else {
            domElements.qualityGroup.classList.add('hidden-container');
        }
    });
    domElements.qualitySlider.addEventListener('input', (e) => {
        domElements.qualityLabel.textContent = Math.round(e.target.value * 100) + '%';
    });

    // Actions
    domElements.resetBtn.addEventListener('click', () => {
        if (cropperInstance) {
            cropperInstance.reset();
            domElements.aspectRatioSelect.value = "NaN";
            cropperInstance.setAspectRatio(NaN);
        }
    });
    domElements.cropDownloadBtn.addEventListener('click', processAndDownload);
}

// --- File Handling (Lego Block: Input) ---
function handleFileSelect(event) {
    if (event.target.files && event.target.files.length > 0) {
        processFile(event.target.files[0]);
    }
}

function processFile(file) {
    if (!file.type.startsWith('image/')) {
        showToast('Error: Please upload an image file.', 'error');
        return;
    }

    currentImageFile = file;
    const objectUrl = URL.createObjectURL(file);
    
    // Switch Views
    domElements.uploadContainer.classList.add('hidden-container');
    domElements.editorContainer.classList.remove('hidden-container');
    domElements.loadingSpinner.classList.remove('hidden-container');

    domElements.imageElement.src = objectUrl;
    domElements.imageElement.classList.remove('hidden-container');

    // Wait for image to load to get dimensions
    domElements.imageElement.onload = () => {
        domElements.originalDims.textContent = `${domElements.imageElement.naturalWidth} x ${domElements.imageElement.naturalHeight}`;
        originalImageRatio = domElements.imageElement.naturalWidth / domElements.imageElement.naturalHeight;
        domElements.loadingSpinner.classList.add('hidden-container');
        initializeCropper();
    };
}

// --- Cropper Initialization (Lego Block: Core Logic) ---
function initializeCropper() {
    if (cropperInstance) {
        cropperInstance.destroy();
    }

    cropperInstance = new Cropper(domElements.imageElement, {
        viewMode: 1,
        dragMode: 'move',
        preview: '.preview-container',
        responsive: true,
        restore: false,
        guides: true,
        center: true,
        highlight: false,
        cropBoxMovable: true,
        cropBoxResizable: true,
        toggleDragModeOnDblclick: false,
        crop(event) {
            // Live update dimensions
            const data = cropperInstance.getData(true);
            domElements.croppedDims.textContent = `${data.width} x ${data.height}`;
            
            // Sync resize inputs if not actively typing
            if (document.activeElement !== domElements.outWidth && document.activeElement !== domElements.outHeight) {
                domElements.outWidth.value = data.width;
                domElements.outHeight.value = data.height;
            }
        },
        zoom(event) {
            domElements.zoomSlider.value = event.detail.ratio;
        }
    });

    showToast('Image loaded successfully!', 'success');
}

// --- Resize Sync Logic ---
function handleResizeWidthChange() {
    if (!cropperInstance || !domElements.lockAspectCheckbox.checked) return;
    const cropData = cropperInstance.getData(true);
    const ratio = cropData.width / cropData.height;
    domElements.outHeight.value = Math.round(domElements.outWidth.value / ratio);
}

function handleResizeHeightChange() {
    if (!cropperInstance || !domElements.lockAspectCheckbox.checked) return;
    const cropData = cropperInstance.getData(true);
    const ratio = cropData.width / cropData.height;
    domElements.outWidth.value = Math.round(domElements.outHeight.value * ratio);
}

// --- Export & Download (Lego Block: Output) ---
async function processAndDownload() {
    if (!cropperInstance) return;

    domElements.cropDownloadBtn.innerHTML = `<div class="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div> Processing...`;
    domElements.cropDownloadBtn.disabled = true;

    try {
        const finalWidth = parseInt(domElements.outWidth.value) || undefined;
        const finalHeight = parseInt(domElements.outHeight.value) || undefined;
        const format = domElements.formatSelect.value;
        const quality = parseFloat(domElements.qualitySlider.value);

        // Get cropped canvas
        const canvas = cropperInstance.getCroppedCanvas({
            width: finalWidth,
            height: finalHeight,
            imageSmoothingEnabled: true,
            imageSmoothingQuality: 'high',
        });

        if (!canvas) throw new Error('Could not create canvas');

        // Export via Fetch API pattern (Blob creation)
        canvas.toBlob((blob) => {
            if (!blob) throw new Error('Canvas is empty');
            
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            
            // Construct filename
            const ext = format.split('/')[1] === 'jpeg' ? 'jpg' : format.split('/')[1];
            const originalName = currentImageFile.name.split('.')[0];
            a.download = `${originalName}-cropped.${ext}`;
            a.href = url;
            a.click();
            
            URL.revokeObjectURL(url);
            showToast('Image downloaded successfully!', 'success');
            
            resetBtnState();
        }, format, quality);

    } catch (error) {
        console.error(error);
        showToast('Error processing image.', 'error');
        resetBtnState();
    }
}

function resetBtnState() {
    domElements.cropDownloadBtn.innerHTML = `
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
        Crop & Download
    `;
    domElements.cropDownloadBtn.disabled = false;
}

// --- Reset App State ---
function resetWorkspace() {
    if (cropperInstance) {
        cropperInstance.destroy();
        cropperInstance = null;
    }
    currentImageFile = null;
    domElements.fileInput.value = '';
    domElements.imageElement.src = '';
    
    domElements.editorContainer.classList.add('hidden-container');
    domElements.uploadContainer.classList.remove('hidden-container');
}

// --- Toast Notifications ---
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500';
    
    toast.className = `toast-enter ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg font-semibold flex items-center gap-2 pointer-events-auto`;
    toast.innerHTML = `
        <span>${message}</span>
    `;

    domElements.toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.replace('toast-enter', 'toast-exit');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Bootstrap
document.addEventListener('DOMContentLoaded', initApp);