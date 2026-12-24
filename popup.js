
// Select HTML elements
const category = document.getElementById("category");
const saveButton = document.getElementById("save-item");
const shoppingList = document.getElementById("shopping-list");
const statusMessage = document.getElementById("status-message");
const itemCount = document.getElementById("item-count");
const emptyMessage = document.getElementById("empty-message");
const itemPreview = document.getElementById("item-preview");

// Store shopping items
let items = [];
let currentTab = null;
let statusTimer;

// Disable saving until initialization is complete
saveButton.disabled = true;

// Limit product names to 50 characters
function truncateTitle(title) {
    const characters = Array.from(title);

    return characters.length > 50
        ? characters.slice(0, 47).join("") + "..."
        : title;
}

// Retrieve and preview the current browser tab
async function previewCurrentItem() {
    try {
        const [tab] = await chrome.tabs.query({
            active: true,
            currentWindow: true
        });

        // Check whether the current tab is a website
        if (!tab || !tab.url || !/^https?:\/\//i.test(tab.url)) {
            itemPreview.textContent = "Please open a shopping website.";
            return;
        }

        currentTab = tab;

        // Display the current product name
        itemPreview.textContent = truncateTitle(
            tab.title || tab.url
        );

        saveButton.disabled = false;

    } catch (error) {
        console.error(error);
        itemPreview.textContent = "Unable to retrieve product.";
    }
}

// Load previously saved shopping items
async function loadItems() {
    const result = await chrome.storage.local.get("items");

    items = result.items || [];

    displayItems();
}

// Save shopping items to persistent Chrome storage
async function saveItems() {
    await chrome.storage.local.set({ items: items });
}

// Save the current product
saveButton.addEventListener("click", async function () {
    try {
        if (!currentTab) {
            showStatus("Please open a shopping website.", true);
            return;
        }

        // Prevent duplicate products
        const duplicate = items.some(
            item => item.url === currentTab.url
        );

        if (duplicate) {
            showStatus("This item is already saved!", true);
            return;
        }

        // Create a new shopping item
        const newItem = {
            id: crypto.randomUUID(),
            title: currentTab.title || currentTab.url,
            url: currentTab.url,
            category: category.value,
            date: new Date().toISOString()
        };

        // Save the updated list
        const updatedItems = [newItem, ...items];

        await chrome.storage.local.set({
            items: updatedItems
        });

        items = updatedItems;

        displayItems();

        showStatus("Item saved successfully!");

    } catch (error) {
        console.error(error);
        showStatus("Unable to save item.", true);
    }
});

// Display saved shopping items
function displayItems() {
    shoppingList.innerHTML = "";

    items.forEach(function (item) {
        const listItem = document.createElement("li");

        // Create a clickable product link
        const link = document.createElement("a");

        link.href = item.url;
        link.textContent = truncateTitle(item.title);
        link.title = item.title;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        // Display the selected category
        const categoryLabel = document.createElement("span");

        categoryLabel.className = "item-category";
        categoryLabel.textContent = item.category;

        // Create a delete button
        const deleteButton = document.createElement("button");

        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function () {
            deleteItem(item.id);
        });

        // Add elements to the shopping list
        listItem.appendChild(link);
        listItem.appendChild(categoryLabel);
        listItem.appendChild(deleteButton);

        shoppingList.appendChild(listItem);
    });

    // Update the item counter
    itemCount.textContent =
        `${items.length} ${items.length === 1 ? "item" : "items"}`;

    // Show or hide the empty message
    emptyMessage.style.display =
        items.length === 0 ? "block" : "none";
}

// Delete a saved shopping item
async function deleteItem(id) {
    try {
        const updatedItems = items.filter(
            item => item.id !== id
        );

        await chrome.storage.local.set({
            items: updatedItems
        });

        items = updatedItems;

        displayItems();

        showStatus("Item removed successfully!");

    } catch (error) {
        console.error(error);
        showStatus("Unable to remove item.", true);
    }
}

// Display temporary success or error messages
function showStatus(message, isError = false) {
    clearTimeout(statusTimer);

    statusMessage.textContent = message;

    statusMessage.style.color =
        isError ? "#f87171" : "#4ade80";

    statusTimer = setTimeout(function () {
        statusMessage.textContent = "";
    }, 3000);
}

// Initialize the extension when the popup opens
async function initialize() {
    try {
        await loadItems();
        await previewCurrentItem();

    } catch (error) {
        console.error(error);
        showStatus("Unable to initialize extension.", true);
    }
}

initialize();