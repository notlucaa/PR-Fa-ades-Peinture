document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // =========================================================================
    // 1. HEADER SCROLL & PROGRESS BAR
    // =========================================================================
    const header = document.getElementById('header');
    const scrollProgress = document.getElementById('scroll-progress');

    const handleScroll = () => {
        const y = window.scrollY;
        if (header) {
            header.classList.toggle('scrolled', y > 40);
        }
        if (scrollProgress) {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0;
            scrollProgress.style.width = `${progress}%`;
        }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    // =========================================================================
    // 2. MOBILE NAVIGATION MENU
    // =========================================================================
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('nav-links');

    if (hamburger && navLinks) {
        const closeMenu = () => {
            navLinks.classList.remove('active');
            hamburger.classList.remove('toggle');
            hamburger.setAttribute('aria-expanded', 'false');
        };

        hamburger.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('active');
            hamburger.classList.toggle('toggle', isOpen);
            hamburger.setAttribute('aria-expanded', String(isOpen));
        });

        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', closeMenu);
        });
    }

    // =========================================================================
    // 3. SCROLL REVEAL & HERO COUNTERS
    // =========================================================================
    const revealEls = document.querySelectorAll('[data-reveal]');
    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        revealEls.forEach(el => revealObserver.observe(el));
    } else {
        revealEls.forEach(el => el.classList.add('revealed'));
    }

    // Animated counters in Hero
    const counters = document.querySelectorAll('.counter[data-target]');
    if (!prefersReducedMotion && counters.length > 0) {
        counters.forEach(el => {
            const target = parseInt(el.dataset.target, 10);
            const suffix = el.dataset.suffix || '';
            const duration = 1200;
            const start = performance.now();

            const tick = (now) => {
                const elapsed = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - elapsed, 3);
                el.textContent = `${Math.round(target * eased)}${suffix}`;
                if (elapsed < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }

    // =========================================================================
    // 4. CONFIGURATEUR & SIMULATEUR DE PRIX INTERACTIF
    // =========================================================================
    const surfaceRange = document.getElementById('surface-range');
    const surfaceVal = document.getElementById('surface-val');
    const surfaceMinus = document.getElementById('surface-minus');
    const surfacePlus = document.getElementById('surface-plus');
    const presetChips = document.querySelectorAll('.preset-chip');

    const workRadios = document.querySelectorAll('input[name="sim-type"]');
    const heightRadios = document.querySelectorAll('input[name="sim-height"]');
    const stateRadios = document.querySelectorAll('input[name="sim-state"]');
    const finishRadios = document.querySelectorAll('input[name="sim-finish"]');
    const aidRadios = document.querySelectorAll('input[name="sim-aid"]');
    const swatchBtns = document.querySelectorAll('.swatch-btn');

    const iteAidSelector = document.getElementById('ite-aid-selector');
    const calcAidesPanel = document.getElementById('calc-aides');
    const calcAidesAmount = document.getElementById('calc-aides-amount');
    const calcNetRange = document.getElementById('calc-net-range');
    const calcPriceRange = document.getElementById('calc-price-range');
    const calcPriceSqm = document.getElementById('calc-price-sqm');
    const priceCaption = document.getElementById('price-caption');

    const previewSwatch = document.getElementById('preview-swatch');
    const previewTintLabel = document.getElementById('preview-tint-label');
    const sumService = document.getElementById('sum-service');
    const sumSurfaceHeight = document.getElementById('sum-surface-height');
    const sumState = document.getElementById('sum-state');
    const sumDuration = document.getElementById('sum-duration');
    const btnPrefillQuote = document.getElementById('btn-prefill-quote');

    const simState = {
        type: 'ravalement',
        surface: 120,
        height: 'rdc',
        condition: 'bon',
        finish: 'taloche',
        aid: 'standard',
        colorHex: '#EDE4D3',
        colorName: 'Pierre de Rognes',
        displayedMin: 4560,
        displayedMax: 8160,
        animFrame: null
    };

    const WORK_RATES = {
        ravalement: {
            min: 38,
            max: 68,
            label: 'Ravalement & Enduit',
            serviceVal: 'ravalement',
            baseDaysPer100: 5
        },
        ite: {
            min: 95,
            max: 155,
            label: 'Isolation Extérieure (ITE)',
            serviceVal: 'ite',
            baseDaysPer100: 9
        },
        peinture: {
            min: 26,
            max: 46,
            label: 'Peinture Extérieure',
            serviceVal: 'peinture_ext',
            baseDaysPer100: 4
        },
        fissures: {
            min: 32,
            max: 58,
            label: 'Fissures & Imperméabilité',
            serviceVal: 'reparation',
            baseDaysPer100: 5
        }
    };

    const HEIGHT_INFO = {
        rdc: { mult: 1.0, label: 'Plain-pied' },
        r1: { mult: 1.09, label: '1 Étage (R+1)' },
        r2: { mult: 1.20, label: '2 Étages +' }
    };

    const STATE_INFO = {
        bon: { mult: 1.0, label: 'Nettoyage HP & fixateur' },
        moyen: { mult: 1.12, label: 'Traitement fissures & reprise' },
        degrade: { mult: 1.26, label: 'Piquage, purge & ragréage complet' }
    };

    const FINISH_INFO = {
        taloche: { mult: 1.0, label: 'Taloché fin' },
        gratte: { mult: 1.04, label: 'Gratté traditionnel' },
        chaux: { mult: 1.16, label: 'Chaux artisanale' }
    };

    const AID_RATES = {
        standard: { perSqm: 20, label: 'Standard / CEE' },
        intermediaire: { perSqm: 45, label: 'Revenus Intermédiaires' },
        modeste: { perSqm: 70, label: 'Revenus Modestes' }
    };

    const formatEuro = (val) => `${Math.round(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} €`;

    const updateSliderTrack = () => {
        if (!surfaceRange) return;
        const min = Number(surfaceRange.min);
        const max = Number(surfaceRange.max);
        const pct = ((simState.surface - min) / (max - min)) * 100;
        surfaceRange.style.background = `linear-gradient(to right, #D95D39 0%, #E2A03F ${pct}%, #E5DDD0 ${pct}%, #E5DDD0 100%)`;
    };

    const syncRadioCards = (radios) => {
        radios.forEach(radio => {
            const label = radio.closest('label');
            if (label) label.classList.toggle('active', radio.checked);
        });
    };

    const animatePriceDisplay = (targetMin, targetMax) => {
        if (!calcPriceRange) return;
        if (simState.animFrame) cancelAnimationFrame(simState.animFrame);

        if (prefersReducedMotion) {
            simState.displayedMin = targetMin;
            simState.displayedMax = targetMax;
            calcPriceRange.textContent = `${formatEuro(targetMin)} – ${formatEuro(targetMax)}`;
            return;
        }

        const startMin = simState.displayedMin;
        const startMax = simState.displayedMax;
        const startTime = performance.now();
        const duration = 260;

        const step = (now) => {
            const t = Math.min(1, (now - startTime) / duration);
            const ease = 1 - Math.pow(1 - t, 3);
            const curMin = Math.round(startMin + (targetMin - startMin) * ease);
            const curMax = Math.round(startMax + (targetMax - startMax) * ease);
            simState.displayedMin = curMin;
            simState.displayedMax = curMax;
            calcPriceRange.textContent = `${formatEuro(curMin)} – ${formatEuro(curMax)}`;
            if (t < 1) {
                simState.animFrame = requestAnimationFrame(step);
            }
        };

        simState.animFrame = requestAnimationFrame(step);
    };

    const calculateEstimate = () => {
        const work = WORK_RATES[simState.type] || WORK_RATES.ravalement;
        const height = HEIGHT_INFO[simState.height] || HEIGHT_INFO.rdc;
        const cond = STATE_INFO[simState.condition] || STATE_INFO.bon;
        const finish = FINISH_INFO[simState.finish] || FINISH_INFO.taloche;

        const combinedMult = height.mult * cond.mult * finish.mult;
        const unitMin = Math.round(work.min * combinedMult);
        const unitMax = Math.round(work.max * combinedMult);
        const totalMin = Math.round((simState.surface * unitMin) / 10) * 10;
        const totalMax = Math.round((simState.surface * unitMax) / 10) * 10;

        const scaleDays = Math.max(3, Math.round((simState.surface / 100) * work.baseDaysPer100 * height.mult));
        const durationText = `${scaleDays} à ${scaleDays + 3} jours ouvrés`;

        let aidAmount = 0;
        let netMin = totalMin;
        let netMax = totalMax;

        if (simState.type === 'ite') {
            const aidInfo = AID_RATES[simState.aid] || AID_RATES.standard;
            aidAmount = Math.min(Math.round(simState.surface * aidInfo.perSqm), Math.round(totalMin * 0.65));
            netMin = Math.max(1500, totalMin - aidAmount);
            netMax = Math.max(2500, totalMax - aidAmount);
        }

        return {
            work,
            height,
            cond,
            finish,
            unitMin,
            unitMax,
            totalMin,
            totalMax,
            aidAmount,
            netMin,
            netMax,
            durationText
        };
    };

    const renderSimulation = () => {
        if (!surfaceRange) return;

        syncRadioCards(workRadios);
        syncRadioCards(heightRadios);
        syncRadioCards(stateRadios);
        syncRadioCards(finishRadios);
        syncRadioCards(aidRadios);

        surfaceRange.value = String(simState.surface);
        if (surfaceVal) surfaceVal.textContent = `${simState.surface} m²`;
        updateSliderTrack();

        presetChips.forEach(chip => {
            const val = Number(chip.dataset.surface);
            chip.classList.toggle('active', val === simState.surface);
        });

        const est = calculateEstimate();

        animatePriceDisplay(est.totalMin, est.totalMax);

        if (calcPriceSqm) {
            calcPriceSqm.textContent = `Soit environ ${est.unitMin} € à ${est.unitMax} € / m² TTC`;
        }
        if (priceCaption) {
            priceCaption.textContent = simState.type === 'ite'
                ? 'Budget total estimé avant aides de l\'État'
                : 'Fourchette estimée (fourniture & pose incluses)';
        }
        if (previewSwatch) {
            previewSwatch.style.backgroundColor = simState.colorHex;
        }
        if (previewTintLabel) {
            previewTintLabel.textContent = `${simState.colorName} • ${est.finish.label}`;
        }
        if (sumService) sumService.textContent = est.work.label;
        if (sumSurfaceHeight) sumSurfaceHeight.textContent = `${simState.surface} m² • ${est.height.label}`;
        if (sumState) sumState.textContent = est.cond.label;
        if (sumDuration) sumDuration.textContent = est.durationText;

        const isIte = simState.type === 'ite';
        if (iteAidSelector) iteAidSelector.style.display = isIte ? 'block' : 'none';
        if (calcAidesPanel) calcAidesPanel.style.display = isIte ? 'flex' : 'none';

        if (isIte && calcAidesAmount && calcNetRange) {
            calcAidesAmount.textContent = `- ${formatEuro(est.aidAmount)}`;
            calcNetRange.textContent = `${formatEuro(est.netMin)} – ${formatEuro(est.netMax)}`;
        }
    };

    const setSurface = (value) => {
        const clamped = Math.max(30, Math.min(350, Math.round(value / 5) * 5));
        simState.surface = clamped;
        renderSimulation();
    };

    if (surfaceRange) {
        surfaceRange.addEventListener('input', (e) => {
            simState.surface = parseInt(e.target.value, 10);
            renderSimulation();
        });

        if (surfaceMinus) {
            surfaceMinus.addEventListener('click', () => setSurface(simState.surface - 10));
        }
        if (surfacePlus) {
            surfacePlus.addEventListener('click', () => setSurface(simState.surface + 10));
        }

        presetChips.forEach(chip => {
            chip.addEventListener('click', () => setSurface(Number(chip.dataset.surface)));
        });

        workRadios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.checked) {
                    simState.type = radio.value;
                    renderSimulation();
                }
            });
        });

        heightRadios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.checked) {
                    simState.height = radio.value;
                    renderSimulation();
                }
            });
        });

        stateRadios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.checked) {
                    simState.condition = radio.value;
                    renderSimulation();
                }
            });
        });

        finishRadios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.checked) {
                    simState.finish = radio.value;
                    renderSimulation();
                }
            });
        });

        aidRadios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.checked) {
                    simState.aid = radio.value;
                    renderSimulation();
                }
            });
        });

        swatchBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                swatchBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                simState.colorHex = btn.dataset.color || '#EDE4D3';
                simState.colorName = btn.dataset.name || 'Pierre de Rognes';
                renderSimulation();
            });
        });

        renderSimulation();
    }

    // Bridge: clicking "Estimer ce projet" on Services / ITE Process pre-selects service in Simulator
    document.querySelectorAll('[data-select-service]').forEach(trigger => {
        trigger.addEventListener('click', () => {
            const targetService = trigger.dataset.selectService;
            const matchingRadio = document.querySelector(`input[name="sim-type"][value="${targetService}"]`);
            if (matchingRadio) {
                matchingRadio.checked = true;
                simState.type = targetService;
                renderSimulation();
            }
        });
    });

    // Bridge: Simulator -> Contact Form Prefill + Banner
    const importedSimBanner = document.getElementById('imported-sim-banner');
    const importedSimSummary = document.getElementById('imported-sim-summary');
    const clearSimBtn = document.getElementById('clear-sim-btn');

    if (btnPrefillQuote) {
        btnPrefillQuote.addEventListener('click', () => {
            const est = calculateEstimate();
            const serviceSelect = document.getElementById('service');
            const messageTextarea = document.getElementById('message');
            const nameInput = document.getElementById('name');

            if (serviceSelect) {
                serviceSelect.value = est.work.serviceVal;
            }

            let summaryLine = `${est.work.label} • ${simState.surface} m² (${est.height.label}) • ${simState.colorName} (${est.finish.label}) • Estimation : ${formatEuro(est.totalMin)} – ${formatEuro(est.totalMax)}`;
            if (simState.type === 'ite') {
                summaryLine += ` (Reste à charge estimé : ${formatEuro(est.netMin)} – ${formatEuro(est.netMax)})`;
            }

            if (messageTextarea) {
                messageTextarea.value = `Bonjour,\n\nSuite à ma simulation sur votre site, je souhaite planifier une visite technique gratuite et obtenir un devis ferme pour :\n- Prestation : ${est.work.label}\n- Surface estimée : ${simState.surface} m² (${est.height.label})\n- État actuel : ${est.cond.label}\n- Finition & teinte souhaitées : ${est.finish.label} — ${simState.colorName}\n- Budget indicatif affiché : ${formatEuro(est.totalMin)} à ${formatEuro(est.totalMax)} TTC${simState.type === 'ite' ? ` (aides estimées : -${formatEuro(est.aidAmount)})` : ''}.`;
            }

            if (importedSimBanner && importedSimSummary) {
                importedSimSummary.textContent = summaryLine;
                importedSimBanner.style.display = 'flex';
            }

            if (nameInput) {
                setTimeout(() => nameInput.focus({ preventScroll: true }), 650);
            }
        });
    }

    if (clearSimBtn && importedSimBanner) {
        clearSimBtn.addEventListener('click', () => {
            importedSimBanner.style.display = 'none';
        });
    }

    // =========================================================================
    // 5. PORTFOLIO TABS, BEFORE/AFTER SLIDERS, ITE STEPPER & GALLERY
    // =========================================================================
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            const targetId = btn.dataset.tab;
            const targetEl = document.getElementById(targetId);
            if (targetEl) targetEl.classList.add('active');

            if (targetId === 'sliders' || targetId === 'gallery') {
                initSliders();
            }
        });
    });

    function initSliders() {
        document.querySelectorAll('.comparison-slider').forEach(slider => {
            if (slider.dataset.initialized) return;
            slider.dataset.initialized = 'true';

            const updateSlider = (clientX) => {
                const rect = slider.getBoundingClientRect();
                if (!rect.width) return;
                let pct = ((clientX - rect.left) / rect.width) * 100;
                pct = Math.max(0, Math.min(100, pct));
                slider.style.setProperty('--position', `${pct}%`);
            };

            let isDragging = false;

            slider.addEventListener('mousedown', (e) => {
                isDragging = true;
                updateSlider(e.clientX);
            });
            window.addEventListener('mousemove', (e) => {
                if (isDragging) updateSlider(e.clientX);
            });
            window.addEventListener('mouseup', () => {
                isDragging = false;
            });

            slider.addEventListener('touchstart', (e) => {
                isDragging = true;
                updateSlider(e.touches[0].clientX);
            }, { passive: true });
            window.addEventListener('touchmove', (e) => {
                if (isDragging && e.touches[0]) updateSlider(e.touches[0].clientX);
            }, { passive: true });
            window.addEventListener('touchend', () => {
                isDragging = false;
            });
        });
    }
    initSliders();

    // ITE Process Stepper
    const stepButtons = document.querySelectorAll('.process-step-btn');
    const processImg = document.getElementById('process-image');
    const processTitle = document.getElementById('process-title');
    const processDesc = document.getElementById('process-description');
    const processStepIndicator = document.getElementById('process-step-indicator');
    const processLineFill = document.getElementById('process-line-fill');

    const stepsData = {
        1: {
            img: 'Resized_Screenshot_20260601_135439_Gallery.jpg',
            title: 'Étape 1 : Diagnostic & Préparation du Support',
            desc: 'Avant toute intervention, nous effectuons un diagnostic précis des façades. Les murs sont nettoyés à haute pression pour éliminer les impuretés, les peintures cloquées et les mousses. Les fissures sont purgées et réparées pour garantir un support parfaitement sain, plan et adhérent.'
        },
        2: {
            img: 'Resized_Screenshot_20260601_135434_Gallery.jpg',
            title: 'Étape 2 : Pose des Panneaux Isolants (ITE)',
            desc: 'Nous procédons au calage et collage des panneaux isolants haute performance directement sur la maçonnerie. Cette enveloppe isolante continue supprime les ponts thermiques et améliore radicalement le confort été comme hiver.'
        },
        3: {
            img: 'Resized_Screenshot_20260601_135428_Gallery.jpg',
            title: 'Étape 3 : Chevillage et Traitement des Joints',
            desc: 'Pour assurer une résistance mécanique irréprochable face au mistral et aux chocs, les panneaux sont fixés à l\'aide de chevilles à expansion certifiées et les joints sont soigneusement calfeutrés.'
        },
        4: {
            img: 'Resized_Screenshot_20260601_135423_Gallery.jpg',
            title: 'Étape 4 : Application du Sous-Enduit Armé',
            desc: 'Une couche de sous-enduit colle est appliquée sur l\'isolant, dans laquelle nous marouflons une armature en fibre de verre (trame). Cette étape cruciale arme la façade et prévient tout risque de microfissuration futur.'
        },
        5: {
            img: 'Resized_Screenshot_20260601_135418_Gallery.jpg',
            title: 'Étape 5 : Finition Décorative & Peinture',
            desc: 'Après séchage complet, nous appliquons l\'enduit de finition taloché ou gratté dans la teinte provençale de votre choix. Votre maison retrouve un aspect neuf, lumineux et durablement protégé.'
        }
    };

    if (stepButtons.length > 0 && processImg) {
        stepButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const stepNum = Number(btn.dataset.step);
                stepButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                if (processLineFill) {
                    const fillPct = ((stepNum - 1) / (stepButtons.length - 1)) * 100;
                    processLineFill.style.width = `${fillPct}%`;
                }

                processImg.classList.add('fade-out');
                setTimeout(() => {
                    const data = stepsData[stepNum];
                    if (data) {
                        processImg.src = data.img;
                        processImg.alt = data.title;
                        if (processTitle) processTitle.textContent = data.title;
                        if (processDesc) processDesc.textContent = data.desc;
                        if (processStepIndicator) processStepIndicator.textContent = String(stepNum);
                    }
                    processImg.classList.remove('fade-out');
                }, 240);
            });
        });
    }

    // Gallery Filters
    const filterButtons = document.querySelectorAll('.filter-btn');
    const galleryItems = document.querySelectorAll('.gallery-item');

    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const filter = btn.dataset.filter;

            galleryItems.forEach(item => {
                const show = filter === 'all' || item.classList.contains(filter);
                item.style.display = show ? 'block' : 'none';
            });
        });
    });

    // =========================================================================
    // 6. SECTION AVIS CLIENTS — FILTRES & CARROUSEL INTERACTIF
    // =========================================================================
    const revFilterBtns = document.querySelectorAll('.rev-filter-btn');
    const reviewCards = document.querySelectorAll('.review-card');
    const reviewsTrack = document.getElementById('reviews-track');
    const revPrevBtn = document.getElementById('rev-prev');
    const revNextBtn = document.getElementById('rev-next');

    revFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            revFilterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const category = btn.dataset.revFilter;

            reviewCards.forEach(card => {
                const match = category === 'all' || card.dataset.category === category;
                card.classList.toggle('is-hidden', !match);
            });

            if (reviewsTrack) {
                reviewsTrack.scrollTo({ left: 0, behavior: 'smooth' });
            }
        });
    });

    const scrollReviews = (direction) => {
        if (!reviewsTrack) return;
        const firstVisible = reviewsTrack.querySelector('.review-card:not(.is-hidden)');
        const step = firstVisible ? firstVisible.offsetWidth + 24 : 380;
        reviewsTrack.scrollBy({ left: direction * step, behavior: 'smooth' });
    };

    if (revPrevBtn) revPrevBtn.addEventListener('click', () => scrollReviews(-1));
    if (revNextBtn) revNextBtn.addEventListener('click', () => scrollReviews(1));

    // =========================================================================
    // 7. FAQ ACCORDION
    // =========================================================================
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const btn = item.querySelector('.faq-question');
        if (!btn) return;
        btn.addEventListener('click', () => {
            const wasActive = item.classList.contains('active');
            faqItems.forEach(other => {
                other.classList.remove('active');
                const otherBtn = other.querySelector('.faq-question');
                if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
            });
            if (!wasActive) {
                item.classList.add('active');
                btn.setAttribute('aria-expanded', 'true');
            }
        });
    });

    // =========================================================================
    // 8. LIGHTBOX MODAL (GALERIE & PHOTOS D'AVIS)
    // =========================================================================
    const lightboxModal = document.getElementById('lightbox-modal');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.getElementById('lightbox-close');
    const lightboxBackdrop = document.querySelector('.lightbox-backdrop');

    document.querySelectorAll('.gallery-img-box').forEach(box => {
        box.addEventListener('click', () => {
            const img = box.querySelector('img');
            const title = box.querySelector('h4')?.textContent || '';
            const desc = box.querySelector('p')?.textContent || '';
            if (!img || !lightboxModal || !lightboxImg) return;

            lightboxImg.src = img.src;
            lightboxImg.alt = img.alt || title;
            if (lightboxCaption) {
                lightboxCaption.textContent = title ? `${title} — ${desc}` : img.alt;
            }
            lightboxModal.classList.add('active');
            lightboxModal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        });
    });

    const closeLightbox = () => {
        if (!lightboxModal) return;
        lightboxModal.classList.remove('active');
        lightboxModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    };

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightboxBackdrop) lightboxBackdrop.addEventListener('click', closeLightbox);
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lightboxModal?.classList.contains('active')) {
            closeLightbox();
        }
    });

    // =========================================================================
    // 9. FORMULAIRE DE CONTACT & TOAST NOTIFICATION
    // =========================================================================
    const contactForm = document.getElementById('main-contact-form');
    const toast = document.getElementById('toast-notification');
    const toastClose = document.getElementById('toast-close');
    const submitBtn = document.getElementById('submit-btn');

    if (contactForm && submitBtn) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const originalHTML = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span><i class="fa-solid fa-circle-notch fa-spin"></i> Envoi de votre demande...</span>';

            setTimeout(() => {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalHTML;
                if (importedSimBanner) importedSimBanner.style.display = 'none';
                contactForm.reset();

                if (toast) {
                    toast.classList.add('show');
                    setTimeout(() => toast.classList.remove('show'), 6500);
                }
            }, 750);
        });
    }

    if (toastClose && toast) {
        toastClose.addEventListener('click', () => toast.classList.remove('show'));
    }
});
