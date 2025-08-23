import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXExporter } from 'three/addons/exporters/FBXExporter.js';
import * as fflate from 'fflate';

document.addEventListener('DOMContentLoaded', () => {
    const fileInput = document.getElementById('file-input');
    const dropZone = document.getElementById('drop-zone');
    const statusEl = document.getElementById('status');
    const downloadLink = document.getElementById('download-link');
    const fileLabel = document.getElementById('file-label');
    const fileLabelText = document.getElementById('file-label-text');
    const progressBarContainer = document.querySelector('.progress-bar-container');
    const progressBar = document.querySelector('.progress-bar');
    const originalFileLabelContent = fileLabel.innerHTML;

    const setStatus = (message, isError = false) => {
        statusEl.textContent = message;
        statusEl.style.color = isError ? 'var(--error-color)' : 'var(--text-color)';
    };
    
    const setProgress = (value) => {
        if (value > 0) {
            progressBarContainer.style.display = 'block';
        } else {
             setTimeout(() => {
                progressBarContainer.style.display = 'none';
                progressBar.style.width = `0%`;
             }, 500);
        }
        progressBar.style.width = `${value}%`;
    }

    const resetUI = () => {
        fileInput.value = ''; // Clear file input
        fileLabel.innerHTML = originalFileLabelContent; // Restore original dropzone content
        setStatus('');
        setProgress(0);
        downloadLink.style.display = 'none';
        URL.revokeObjectURL(downloadLink.href); // Clean up object URL
    };

    const handleFile = (file) => {
        if (!file || !/\.(gltf|glb)$/i.test(file.name)) {
            setStatus('Please select a .gltf or .glb file.', true);
            return;
        }

        setStatus('Reading file...');
        setProgress(10);
        downloadLink.style.display = 'none';
        
        // Update file label text directly since we reset the whole innerHTML later
        dropZone.querySelector('#file-label-text').textContent = `Selected: ${file.name}`;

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
                            const exporter = new FBXExporter({ fflate: fflate });
                            const fbxData = exporter.parse(gltf.scene, { binary: true });
                            
                            setStatus('Conversion successful! Downloading...');
                            setProgress(100);
                            
                            const blob = new Blob([fbxData], { type: 'application/octet-stream' });
                            const url = URL.createObjectURL(blob);
                            
                            downloadLink.href = url;
                            const originalFilename = file.name.substring(0, file.name.lastIndexOf('.'));
                            downloadLink.download = `${originalFilename}.fbx`;
                            downloadLink.click(); // Trigger download automatically

                            setTimeout(resetUI, 2000); // Reset UI after a short delay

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