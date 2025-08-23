import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXExporter } from 'three/addons/exporters/FBXExporter.js';

document.addEventListener('DOMContentLoaded', () => {
    const fileInput = document.getElementById('file-input');
    const dropZone = document.getElementById('drop-zone');
    const statusEl = document.getElementById('status');
    const downloadLink = document.getElementById('download-link');
    const fileLabelText = document.getElementById('file-label-text');
    const progressBarContainer = document.querySelector('.progress-bar-container');
    const progressBar = document.querySelector('.progress-bar');

    const setStatus = (message, isError = false) => {
        statusEl.textContent = message;
        statusEl.style.color = isError ? 'var(--error-color)' : 'var(--text-color)';
    };
    
    const setProgress = (value) => {
        if (value > 0 && value < 100) {
            progressBarContainer.style.display = 'block';
        } else {
             setTimeout(() => progressBarContainer.style.display = 'none', 500);
        }
        progressBar.style.width = `${value}%`;
    }

    const handleFile = (file) => {
        if (!file || !/\.(gltf|glb)$/i.test(file.name)) {
            setStatus('Please select a .gltf or .glb file.', true);
            return;
        }

        setStatus('Reading file...');
        setProgress(10);
        downloadLink.style.display = 'none';
        fileLabelText.textContent = `Selected: ${file.name}`;

        const reader = new FileReader();
        reader.onload = (event) => {
            setStatus('Parsing 3D model...');
            setProgress(30);
            const loader = new GLTFLoader();
            loader.parse(
                event.target.result,
                '',
                (gltf) => {
                    setStatus('Converting to FBX...');
                    setProgress(70);
                    // Use a timeout to allow the UI to update before the potentially blocking export process
                    setTimeout(() => {
                        try {
                            const exporter = new FBXExporter();
                            const fbxData = exporter.parse(gltf.scene, { binary: true });
                            
                            setStatus('Conversion successful!');
                            setProgress(100);
                            
                            const blob = new Blob([fbxData], { type: 'application/octet-stream' });
                            const url = URL.createObjectURL(blob);
                            
                            downloadLink.href = url;
                            const originalFilename = file.name.substring(0, file.name.lastIndexOf('.'));
                            downloadLink.download = `${originalFilename}.fbx`;
                            downloadLink.style.display = 'inline-block';

                        } catch (error) {
                            console.error('An error happened during FBX export:', error);
                            setStatus('Error during FBX conversion. Check console for details.', true);
                            setProgress(0);
                        }
                    }, 50);
                },
                (error) => {
                    console.error('An error happened during GLTF parsing:', error);
                    setStatus('Error parsing GLTF file. Check console for details.', true);
                    setProgress(0);
                }
            );
        };
        reader.readAsArrayBuffer(file);
    };

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    // Drag and drop functionality
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            fileInput.files = e.dataTransfer.files;
            handleFile(e.dataTransfer.files[0]);
        }
    });

    // Prevent dropping files outside the drop zone
    window.addEventListener('dragover', (e) => e.preventDefault(), false);
    window.addEventListener('drop', (e) => e.preventDefault(), false);

});

