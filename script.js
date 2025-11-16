// Variable global para almacenar todos los productos una vez cargados de la API
let allProducts = [];
// Array para almacenar los productos en el carrito. Carga desde LocalStorage.
let cart = JSON.parse(localStorage.getItem('shopMasterCart')) || []; 

// Referencias a elementos del DOM
const productsContainer = document.getElementById('products-container');
const cartItemsContainer = document.getElementById('cart-items-container');
const cartTotalElement = document.getElementById('cart-total');
const cartCountElement = document.getElementById('cart-count');
const checkoutBtn = document.getElementById('checkout-btn');
const paymentForm = document.getElementById('payment-form');

// ====================================================================
// FUNCIÓN 1: CARGAR PRODUCTOS DE LA API
// ====================================================================
async function fetchProducts() {
    try {
        const response = await fetch('https://fakestoreapi.com/products');
        allProducts = await response.json();
        renderProducts(allProducts); 
        updateCartDisplay(); // Inicializar el carrito al cargar la página
    } catch (error) {
        console.error('Error al cargar los productos:', error);
        productsContainer.innerHTML = `<div class="alert alert-danger w-100">
            Error al cargar los productos. Por favor, intente más tarde.
        </div>`;
    }
}

// ====================================================================
// FUNCIÓN 2: RENDERIZAR LAS CARDS DE PRODUCTOS
// ====================================================================
function renderProducts(products) {
    productsContainer.innerHTML = '';
    products.forEach(product => {
        const productCard = `
            <div class="col">
                <div class="card h-100 shadow-sm">
                    <img src="${product.image}" class="card-img-top" alt="${product.title}">
                    <div class="card-body">
                        <h5 class="card-title">${product.title.substring(0, 50)}...</h5>
                        <p class="product-description-short">${product.description.substring(0, 80)}...</p>
                        <p class="h4 product-price">$${product.price.toFixed(2)}</p>
                        <button class="btn btn-secondary w-100 mt-2 view-details-btn" 
                                data-bs-toggle="modal" 
                                data-bs-target="#productModal" 
                                data-bs-id="${product.id}">
                            VER DETALLES
                        </button>
                    </div>
                </div>
            </div>
        `;
        productsContainer.innerHTML += productCard;
    });

    // Event listener para abrir el modal de detalles
    document.querySelectorAll('.view-details-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            const productId = parseInt(e.currentTarget.getAttribute('data-bs-id'));
            showProductModal(productId);
        });
    });
}

// ====================================================================
// FUNCIÓN 3: MOSTRAR DETALLES EN EL MODAL
// ====================================================================
function showProductModal(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    // Llenar el modal con los datos del producto
    document.getElementById('modal-product-image').src = product.image;
    document.getElementById('modal-product-title').textContent = product.title;
    document.getElementById('modal-product-category').textContent = product.category;
    document.getElementById('modal-product-description').textContent = product.description;
    document.getElementById('modal-product-price').textContent = `$${product.price.toFixed(2)}`;
    
    // Configurar el botón de agregar al carrito con el ID correcto
    const addToCartBtn = document.getElementById('add-to-cart-btn');
    addToCartBtn.setAttribute('data-product-id', product.id);
    document.getElementById('modal-product-quantity').value = 1; 
}

// ====================================================================
// FUNCIÓN 4: LÓGICA DEL CARRITO
// ====================================================================

// Evento para agregar producto al carrito
document.getElementById('add-to-cart-btn').addEventListener('click', (e) => {
    const productId = parseInt(e.currentTarget.getAttribute('data-product-id'));
    const quantity = parseInt(document.getElementById('modal-product-quantity').value);
    
    const product = allProducts.find(p => p.id === productId);

    if (product && quantity > 0) {
        const cartItemIndex = cart.findIndex(item => item.id === productId);

        if (cartItemIndex > -1) {
            cart[cartItemIndex].quantity += quantity;
        } else {
            cart.push({...product, quantity: quantity});
        }

        saveCart();
        updateCartDisplay();
        
        alert(`✅ ${quantity}x ${product.title.substring(0, 30)}... agregado a la bolsa.`);
        
        // Cerrar el modal
        const modalElement = document.getElementById('productModal');
        const modal = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
        modal.hide();
    }
});

// Guardar el carrito en LocalStorage
function saveCart() {
    localStorage.setItem('shopMasterCart', JSON.stringify(cart));
}

// Actualizar la vista del carrito (Offcanvas)
function updateCartDisplay() {
    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="text-center text-muted mt-5">Tu bolsa está vacía 😔</p>';
        cartTotalElement.textContent = '$0.00';
        cartCountElement.textContent = 0;
        checkoutBtn.disabled = true;
        return;
    }

    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;

        const cartItemHTML = `
            <div class="d-flex align-items-center border-bottom py-2">
                <img src="${item.image}" alt="${item.title}" style="width: 50px; height: 50px; object-fit: contain;" class="me-2 rounded">
                <div class="flex-grow-1">
                    <h6 class="mb-0">${item.title.substring(0, 35)}...</h6>
                    <p class="mb-0 text-muted small">$${item.price.toFixed(2)} x ${item.quantity} = <strong class="text-secondary">$${itemTotal.toFixed(2)}</strong></p>
                </div>
                <div class="d-flex align-items-center">
                    <button class="btn btn-sm btn-outline-secondary me-1" onclick="updateQuantity(${item.id}, -1)">
                        <i class="fas fa-minus"></i>
                    </button>
                    <span class="fw-bold me-1">${item.quantity}</span>
                    <button class="btn btn-sm btn-outline-secondary me-3" onclick="updateQuantity(${item.id}, 1)">
                        <i class="fas fa-plus"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="removeItem(${item.id})">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            </div>
        `;
        cartItemsContainer.innerHTML += cartItemHTML;
    });

    cartTotalElement.textContent = `$${total.toFixed(2)}`;
    cartCountElement.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
    checkoutBtn.disabled = false;
}

// Modificar cantidad del producto en el carrito
window.updateQuantity = function(productId, change) {
    const item = cart.find(i => i.id === productId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeItem(productId);
        } else {
            saveCart();
            updateCartDisplay();
        }
    }
};

// Eliminar producto del carrito
window.removeItem = function(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartDisplay();
};

// ====================================================================
// FUNCIÓN 5: PASARELA DE PAGO Y GENERACIÓN DE TICKET
// ====================================================================

paymentForm.addEventListener('submit', function(e) {
    e.preventDefault();
    
    // Validación básica de formulario
    const fullName = document.getElementById('fullName').value;
    const cardNumber = document.getElementById('cardNumber').value;
    const expiryDate = document.getElementById('expiryDate').value;
    const cvc = document.getElementById('cvc').value;

    if (!fullName || cardNumber.length !== 16 || expiryDate.length !== 5 || (cvc.length !== 3 && cvc.length !== 4)) {
        alert("⚠️ Por favor, complete todos los campos de pago correctamente.");
        return;
    }

    // Guardar el carrito actual antes de limpiarlo para el ticket
    const finalCart = JSON.parse(localStorage.getItem('shopMasterCart')) || [];
    
    alert(`✅ Pago de $${cartTotalElement.textContent} procesado con éxito. Generando ticket...`);
    
    // Generar y descargar el ticket
    generateThermalTicket(fullName, finalCart);

    // Limpiar el carrito después de la compra exitosa
    cart = [];
    saveCart();
    updateCartDisplay();
    
    // Cerrar el modal de pago
    const modalElement = document.getElementById('paymentModal');
    const modal = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
    modal.hide();
});

// Generar Ticket en formato PDF (Estilo Térmico)
function generateThermalTicket(clientName, finalCart) {
    const { jsPDF } = window.jspdf;
    
    // Configuración para simular un recibo térmico (58mm de ancho)
    const doc = new jsPDF({
        unit: 'mm',
        format: [58, 200] // Altura ajustable
    });

    let y = 5; 
    const lineHeight = 3.5; 
    const margin = 2; 

    // Usar una fuente monoespaciada para el estilo de ticket
    doc.setFont('courier', 'normal'); 
    doc.setFontSize(8);

    // 1. Encabezado del Ticket
    doc.text('========================================', margin, y);
    y += lineHeight;
    doc.setFontSize(10);
    doc.text('SHOPMASTER - COMPROBANTE DE VENTA', margin + 3, y);
    y += lineHeight;
    doc.setFontSize(8);
    doc.text('Tienda de Lujo y Tecnologia', margin + 3, y);
    y += lineHeight;
    doc.text('========================================', margin, y);
    y += lineHeight;
    
    // 2. Datos de la Transacción
    const today = new Date();
    doc.text(`Fecha: ${today.toLocaleDateString()}`, margin, y);
    y += lineHeight;
    doc.text(`Hora: ${today.toLocaleTimeString()}`, margin, y);
    y += lineHeight;
    doc.text(`Cliente: ${clientName}`, margin, y);
    y += lineHeight * 1.5;

    // 3. Detalle de Productos
    let finalTotal = 0;
    
    doc.text('CANT. DESCRIPCION           PRECIO', margin, y);
    y += lineHeight;
    doc.text('----------------------------------------', margin, y);
    y += lineHeight;

    finalCart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        finalTotal += itemTotal;
        
        // Formateo para que encaje
        const quantityText = String(item.quantity).padStart(4, ' ');
        const priceText = `$${itemTotal.toFixed(2)}`;
        const description = item.title.substring(0, 20).padEnd(20, ' ');
        
        doc.text(`${quantityText} ${description} ${priceText}`, margin, y);
        y += lineHeight;
    });

    // 4. Pie de página y Total
    y += lineHeight;
    doc.text('----------------------------------------', margin, y);
    y += lineHeight;
    
    doc.setFontSize(10);
    const totalLabel = 'TOTAL PAGADO:';
    const totalAmount = `$${finalTotal.toFixed(2)}`;
    
    // Cálculo para alinear el total a la derecha
    const totalX = 58 - margin - doc.getStringUnitWidth(totalAmount) * doc.internal.getFontSize() / doc.internal.scaleFactor;

    doc.text(totalLabel, margin, y);
    doc.text(totalAmount, totalX, y);
    y += lineHeight * 2;
    
    doc.setFontSize(8);
    doc.text('¡GRACIAS POR SU COMPRA!', margin + 5, y);
    y += lineHeight;
    doc.text('========================================', margin, y);

    // Guardar el PDF
    doc.save(`Ticket_ShopMaster_${today.getTime()}.pdf`);
}

// ====================================================================
// INICIO DEL SCRIPT
// ====================================================================
document.addEventListener('DOMContentLoaded', fetchProducts);