document.addEventListener('DOMContentLoaded', () => {

    /* ==========================================================================
       THEME SWITCHER
       ========================================================================== */
    const themeToggle = document.getElementById('themeToggle');
    const body = document.body;

    // Load theme preference from localStorage or default to light
    const currentTheme = localStorage.getItem('theme') || 'light-theme';
    body.className = currentTheme;

    themeToggle.addEventListener('click', () => {
        if (body.classList.contains('light-theme')) {
            body.classList.remove('light-theme');
            body.classList.add('dark-theme');
            localStorage.setItem('theme', 'dark-theme');
        } else {
            body.classList.remove('dark-theme');
            body.classList.add('light-theme');
            localStorage.setItem('theme', 'light-theme');
        }
    });

    /* ==========================================================================
       SCROLL EFFECTS (HEADER SHRINK)
       ========================================================================== */
    const header = document.querySelector('.header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    /* ==========================================================================
       MOBILE MENU TOGGLE
       ========================================================================== */
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navMenu = document.getElementById('navMenu');
    const navLinks = document.querySelectorAll('.nav-link');

    mobileMenuBtn.addEventListener('click', () => {
        mobileMenuBtn.classList.toggle('open');
        navMenu.classList.toggle('open');
    });

    // Close menu when clicking a link
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            mobileMenuBtn.classList.remove('open');
            navMenu.classList.remove('open');
            
            // Manage active class
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });

    /* ==========================================================================
       SCROLL REVEAL ANIMATIONS
       ========================================================================== */
    const revealElements = document.querySelectorAll('.scroll-reveal');
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                revealObserver.unobserve(entry.target); // Reveal once
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: '0px 0px -50px 0px'
    });

    revealElements.forEach(el => revealObserver.observe(el));

    /* ==========================================================================
       INITIALIZE DATE PICKERS
       ========================================================================== */
    const qcCheckin = document.getElementById('qc-checkin');
    const qcCheckout = document.getElementById('qc-checkout');
    const bkCheckin = document.getElementById('bk-checkin');
    const bkCheckout = document.getElementById('bk-checkout');

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Format to YYYY-MM-DD
    const formatDate = (date) => {
        const d = new Date(date);
        let month = '' + (d.getMonth() + 1);
        let day = '' + d.getDate();
        const year = d.getFullYear();

        if (month.length < 2) month = '0' + month;
        if (day.length < 2) day = '0' + day;

        return [year, month, day].join('-');
    };

    // Set default and min values for inputs
    const todayStr = formatDate(today);
    const tomorrowStr = formatDate(tomorrow);

    if (qcCheckin) {
        qcCheckin.value = todayStr;
        qcCheckin.min = todayStr;
    }
    if (qcCheckout) {
        qcCheckout.value = tomorrowStr;
        qcCheckout.min = tomorrowStr;
    }
    if (bkCheckin) {
        bkCheckin.value = todayStr;
        bkCheckin.min = todayStr;
    }
    if (bkCheckout) {
        bkCheckout.value = tomorrowStr;
        bkCheckout.min = tomorrowStr;
    }

    // Keep check-out date ahead of check-in date
    const handleCheckinChange = (checkinInput, checkoutInput) => {
        const selectedCheckin = new Date(checkinInput.value);
        const nextDay = new Date(selectedCheckin);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayStr = formatDate(nextDay);
        
        checkoutInput.min = nextDayStr;
        if (new Date(checkoutInput.value) <= selectedCheckin) {
            checkoutInput.value = nextDayStr;
        }
    };

    if (qcCheckin && qcCheckout) {
        qcCheckin.addEventListener('change', () => {
            handleCheckinChange(qcCheckin, qcCheckout);
        });
    }
    if (bkCheckin && bkCheckout) {
        bkCheckin.addEventListener('change', () => {
            handleCheckinChange(bkCheckin, bkCheckout);
            calculatePrice();
        });
        bkCheckout.addEventListener('change', calculatePrice);
    }

    /* ==========================================================================
       ROOM CALCULATOR ENGINE
       ========================================================================== */
    const roomSelect = document.getElementById('bk-room');
    const guestSelect = document.getElementById('bk-guests');
    const addonCheckboxes = document.querySelectorAll('.addon-checkbox');

    // Summary Elements
    const summaryRoomLabel = document.getElementById('summary-room-label');
    const summaryRoomCost = document.getElementById('summary-room-cost');
    const summaryNights = document.getElementById('summary-nights');
    const summaryLodgingTotal = document.getElementById('summary-lodging-total');
    const summaryAddonsTotal = document.getElementById('summary-addons-total');
    const summaryAddonsList = document.getElementById('summary-addons-list');
    const summaryEstimatedTotal = document.getElementById('summary-estimated-total');

    const calculatePrice = () => {
        if (!roomSelect || !bkCheckin || !bkCheckout) return;

        // Get Room info
        const selectedRoomOption = roomSelect.options[roomSelect.selectedIndex];
        const roomName = selectedRoomOption.text.split(' (')[0];
        const roomPrice = parseInt(selectedRoomOption.getAttribute('data-price'));

        // Calculate nights
        const checkinDate = new Date(bkCheckin.value);
        const checkoutDate = new Date(bkCheckout.value);
        const diffTime = Math.abs(checkoutDate - checkinDate);
        const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

        // Base lodging calculation
        const lodgingTotal = roomPrice * nights;

        // Addons calculation
        let addonsTotal = 0;
        let addonsHTML = '';

        addonCheckboxes.forEach(checkbox => {
            if (checkbox.checked) {
                const price = parseInt(checkbox.getAttribute('data-price'));
                const id = checkbox.id;
                let finalPrice = price;
                let priceLabel = `₹${price.toLocaleString('en-IN')}`;

                if (id === 'add-dinner') {
                    // Per night addon
                    finalPrice = price * nights;
                    priceLabel = `₹${price.toLocaleString('en-IN')} x ${nights} night(s)`;
                }

                addonsTotal += finalPrice;

                // Add to summary list
                const name = checkbox.nextElementSibling.nextElementSibling.textContent.split(' (')[0];
                addonsHTML += `
                    <div class="addon-summary-row">
                        <span>${name}</span>
                        <span>₹${finalPrice.toLocaleString('en-IN')} <small style="font-size:0.7rem; opacity:0.75">(${priceLabel})</small></span>
                    </div>
                `;
            }
        });

        const totalEst = lodgingTotal + addonsTotal;

        // Update UI Text
        summaryRoomLabel.textContent = roomName;
        summaryRoomCost.textContent = `₹${roomPrice.toLocaleString('en-IN')} / night`;
        summaryNights.textContent = `${nights} night(s)`;
        summaryLodgingTotal.textContent = `₹${lodgingTotal.toLocaleString('en-IN')}`;
        summaryAddonsTotal.textContent = `₹${addonsTotal.toLocaleString('en-IN')}`;
        
        if (addonsHTML) {
            summaryAddonsList.innerHTML = addonsHTML;
        } else {
            summaryAddonsList.innerHTML = '<p class="empty-addons">No extra services selected</p>';
        }

        summaryEstimatedTotal.textContent = `₹${totalEst.toLocaleString('en-IN')}`;

        return {
            roomName,
            nights,
            totalEst
        };
    };

    // Attach form triggers
    if (roomSelect) roomSelect.addEventListener('change', calculatePrice);
    if (addonCheckboxes.length > 0) {
        addonCheckboxes.forEach(box => box.addEventListener('change', calculatePrice));
    }

    // Trigger initial calculation
    calculatePrice();

    /* ==========================================================================
       WIDGET & SELECTION CONNECTORS
       ========================================================================== */
    // Select Room click from Cards
    const selectRoomBtns = document.querySelectorAll('.select-room-btn');
    selectRoomBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const roomVal = btn.getAttribute('data-room');
            if (roomSelect) {
                roomSelect.value = roomVal;
                calculatePrice();
                
                // Scroll to booking smooth
                const target = document.querySelector('#booking');
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // Quick check availability button
    const qcSubmitBtn = document.getElementById('qc-submit-btn');
    if (qcSubmitBtn) {
        qcSubmitBtn.addEventListener('click', () => {
            const roomVal = document.getElementById('qc-room').value;
            const checkinVal = qcCheckin.value;
            const checkoutVal = qcCheckout.value;
            const guestVal = document.getElementById('qc-guests').value;

            if (roomSelect && bkCheckin && bkCheckout && guestSelect) {
                roomSelect.value = roomVal;
                bkCheckin.value = checkinVal;
                bkCheckout.value = checkoutVal;
                guestSelect.value = guestVal;

                // Sync min dates
                bkCheckout.min = qcCheckout.min;

                calculatePrice();

                // Scroll to booking smooth
                const target = document.querySelector('#booking');
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }

    /* ==========================================================================
       LIGHTBOX GALLERY
       ========================================================================== */
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxCaption = document.getElementById('lightboxCaption');
    const lightboxClose = document.getElementById('lightboxClose');
    const galleryItems = document.querySelectorAll('.gallery-item');

    galleryItems.forEach(item => {
        item.addEventListener('click', () => {
            const imgSrc = item.getAttribute('data-src');
            const imgCap = item.querySelector('.gallery-caption').textContent;

            lightboxImg.src = imgSrc;
            lightboxCaption.textContent = imgCap;
            
            lightbox.style.display = 'block';
            setTimeout(() => {
                lightbox.classList.add('open');
            }, 10);
        });
    });

    const closeLightbox = () => {
        lightbox.classList.remove('open');
        setTimeout(() => {
            lightbox.style.display = 'none';
        }, 300);
    };

    if (lightboxClose) {
        lightboxClose.addEventListener('click', closeLightbox);
    }
    if (lightbox) {
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox || e.target === lightboxClose) {
                closeLightbox();
            }
        });
    }

    /* ==========================================================================
       MODALS & SUBMISSIONS
       ========================================================================== */
    const bookingForm = document.getElementById('booking-form');
    const bookingModal = document.getElementById('bookingModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    
    // Modal Text nodes
    const modalRoomName = document.getElementById('modal-room-name');
    const modalTotalPrice = document.getElementById('modal-total-price');
    const modalPhone = document.getElementById('modal-phone');

    if (bookingForm) {
        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();

            // Calculate final state
            const pricingState = calculatePrice();
            const phoneNumber = document.getElementById('bk-phone').value;

            // Pop values to modal
            if (modalRoomName) modalRoomName.textContent = pricingState.roomName;
            if (modalTotalPrice) modalTotalPrice.textContent = `₹${pricingState.totalEst.toLocaleString('en-IN')}`;
            if (modalPhone) modalPhone.textContent = phoneNumber;

            // Open Modal
            if (bookingModal) {
                bookingModal.classList.add('open');
            }

            // Clear inputs
            bookingForm.reset();
            // Re-initialize default dates
            bkCheckin.value = todayStr;
            bkCheckout.value = tomorrowStr;
            bkCheckout.min = tomorrowStr;
            calculatePrice();
        });
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            if (bookingModal) {
                bookingModal.classList.remove('open');
            }
        });
    }

    // Direct Inquiry form
    const inquiryForm = document.getElementById('inquiry-form');
    if (inquiryForm) {
        inquiryForm.addEventListener('submit', (e) => {
            e.preventDefault();
            alert('Thank you for your message! Our guest services coordinator will get back to you shortly.');
            inquiryForm.reset();
        });
    }
});
