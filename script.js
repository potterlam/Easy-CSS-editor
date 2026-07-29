document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("canvas");
    const addSmallBtn = document.getElementById("add-small");
    const addMediumBtn = document.getElementById("add-medium");
    const addLargeBtn = document.getElementById("add-large");
    const generateBtn = document.getElementById("generate-prompt");
    const outputArea = document.getElementById("output-prompt");
    
    // New tools
    const snapGridBtn = document.getElementById("snap-grid");
    const alignLeftBtn = document.getElementById("align-left");
    const alignTopBtn = document.getElementById("align-top");

    let zIndexCounter = 100;
    let boxCounter = 1;
    let snapToGrid = false;

    snapGridBtn.addEventListener("click", () => {
        snapToGrid = !snapToGrid;
        snapGridBtn.style.background = snapToGrid ? "#d3f9d8" : "";
        snapGridBtn.textContent = snapToGrid ? "🧲 貼齊網格 (已開啟)" : "🧲 貼齊網格 (Snap to Grid)";
    });

    alignLeftBtn.addEventListener("click", () => {
        const boxes = document.querySelectorAll(".box");
        if (boxes.length === 0) return;
        let minLeft = Infinity;
        boxes.forEach(b => {
            const l = parseInt(b.style.left, 10);
            if (l < minLeft) minLeft = l;
        });
        boxes.forEach(b => b.style.left = minLeft + "px");
    });

    alignTopBtn.addEventListener("click", () => {
        const boxes = document.querySelectorAll(".box");
        if (boxes.length === 0) return;
        let minTop = Infinity;
        boxes.forEach(b => {
            const t = parseInt(b.style.top, 10);
            if (t < minTop) minTop = t;
        });
        boxes.forEach(b => b.style.top = minTop + "px");
    });

    // Create a new box component
    function createBox(type, label, initLeft = null, initTop = null, initWidth = null, initHeight = null, initContent = "") {
        const box = document.createElement("div");
        box.className = `box ${type}`;
        
        // Initial random placement slightly offset
        const offset = (boxCounter * 20) % 200;
        box.style.left = initLeft !== null ? initLeft + "px" : `${50 + offset}px`;
        box.style.top = initTop !== null ? initTop + "px" : `${50 + offset}px`;
        
        if (initWidth) box.style.width = initWidth;
        if (initHeight) box.style.height = initHeight;

        box.style.zIndex = zIndexCounter++;

        box.innerHTML = `
            <div class="drag-handle">
                <span>📍 ${label}</span>
                <div class="box-actions">
                    <button class="duplicate-btn" title="複製此區塊">📄</button>
                    <button class="delete-btn" title="刪除此區塊">✖</button>
                </div>
            </div>
            <textarea class="box-info" placeholder="想在這裡放什麼資料？ 例如：使用者大頭貼、產品介紹文字、圖表...">${initContent}</textarea>
        `;

        canvas.appendChild(box);
        makeDraggable(box);

        // Delete basic function
        box.querySelector(".delete-btn").addEventListener("click", () => {
            box.remove();
        });

        // Duplicate basic function
        box.querySelector(".duplicate-btn").addEventListener("click", () => {
            const currentLeft = parseInt(box.style.left, 10) || 0;
            const currentTop = parseInt(box.style.top, 10) || 0;
            const content = box.querySelector(".box-info").value;
            // Native resizable boxes use inline style or computed styles
            const width = box.style.width || box.offsetWidth + "px";
            const height = box.style.height || box.offsetHeight + "px";
            
            // offset the duplicate slightly
            createBox(type, label, currentLeft + 20, currentTop + 20, width, height, content);
        });

        boxCounter++;
    }

    addSmallBtn.addEventListener("click", () => createBox("small", "小區塊"));
    addMediumBtn.addEventListener("click", () => createBox("medium", "中區塊"));
    addLargeBtn.addEventListener("click", () => createBox("large", "大區塊"));

    // Generate output schema/prompt for AI
    generateBtn.addEventListener("click", () => {
        const boxes = document.querySelectorAll(".box");
        if (boxes.length === 0) {
            outputArea.value = "請先在畫布上新增並排列一些區塊。";
            return;
        }

        let prompt = `Act as an expert Frontend Developer and UX/UI Designer. I have created a rough wireframe layout. Please generate the necessary HTML, CSS (and JS if slightly needed) to recreate this layout responsibly.\n\n`;
        prompt += `=== Layout Components (Relative Placements) ===\n`;

        boxes.forEach((box, index) => {
            const isSmall = box.classList.contains("small");
            const isMedium = box.classList.contains("medium");
            
            const sizeDesc = isSmall ? "Small Box" : isMedium ? "Medium Box" : "Large Box";
            const content = box.querySelector(".box-info").value || "Placeholder Content (Add some text or graphics)";
            
            const left = parseInt(box.style.left, 10);
            const top = parseInt(box.style.top, 10);
            const width = box.offsetWidth;
            const height = box.offsetHeight;

            prompt += `\n[Component ${index + 1}]\n`;
            prompt += `- Type/Size: ${sizeDesc} (approx. ${width}px width, ${height}px height)\n`;
            prompt += `- Exact wireframe position: Left: ${left}px, Top: ${top}px\n`;
            prompt += `- Intended Data / Content / User requirement: "${content}"\n`;
        });

        prompt += `\n=== Instructions ===\n`;
        prompt += `1. Do NOT just use absolute positioning in the final code. Instead, analyze the relative X/Y coordinates above and convert them into a smart, responsive modern layout using CSS Flexbox or CSS Grid.\n`;
        prompt += `2. Ensure the content descriptions inside the boxes are represented semantically (e.g., if it says 'user profile', use image/header tags).\n`;
        prompt += `3. Give it a clean, modern aesthetic with nice spacing (margins/padding), soft shadows, and proper typography.\n`;

        outputArea.value = prompt;
        outputArea.select();
    });

    // Make element dragged
    function makeDraggable(element) {
        const handle = element.querySelector(".drag-handle");
        let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;

        handle.onmousedown = dragMouseDown;

        function dragMouseDown(e) {
            e.preventDefault();
            element.style.zIndex = zIndexCounter++; // Bring to front
            pos3 = e.clientX;
            pos4 = e.clientY;
            document.onmouseup = closeDragElement;
            document.onmousemove = elementDrag;
        }

        function elementDrag(e) {
            e.preventDefault();
            pos1 = pos3 - e.clientX;
            pos2 = pos4 - e.clientY;
            pos3 = e.clientX;
            pos4 = e.clientY;
            
            let newTop = element.offsetTop - pos2;
            let newLeft = element.offsetLeft - pos1;
            
            // Boundary constraints (don't let it drag out of the top/left visible canvas)
            if(newTop < 0) newTop = 0;
            if(newLeft < 0) newLeft = 0;

            if (snapToGrid) {
                newTop = Math.round(newTop / 20) * 20;
                newLeft = Math.round(newLeft / 20) * 20;
            }

            element.style.top = newTop + "px";
            element.style.left = newLeft + "px";
        }

        function closeDragElement() {
            document.onmouseup = null;
            document.onmousemove = null;
        }
    }
});