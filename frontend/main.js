// Main JavaScript file

document.addEventListener('DOMContentLoaded', function() {
    // 1. Initialize Date Inputs (Existing Functionality)
    const today = new Date().toISOString().split('T')[0];
    const dateInputs = document.querySelectorAll('input[type="date"]');
    dateInputs.forEach(input => {
        input.setAttribute('min', today);
    });

    // 2. Scroll Effects (Navbar & Scroll-To-Top)
    const navbar = document.querySelector('.navbar');
    const scrollTopBtn = document.getElementById('scrollTopBtn');
    
    function handleScroll() {
        // --- Navbar shrink/background change ---
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        // --- Show/hide scroll-to-top button ---
        if (scrollTopBtn) {
            if (window.scrollY > 300) {
                scrollTopBtn.classList.add('show');
            } else {
                scrollTopBtn.classList.remove('show');
            }
        }
    }

    window.addEventListener('scroll', handleScroll);

    if (scrollTopBtn) {
        scrollTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    // Run once on load to check initial position
    handleScroll();

    // 3. NEW DYNAMIC FUNCTIONALITY: Intersection Observer for Scroll Animations
    const animatedElements = document.querySelectorAll('.animate-on-scroll, .animate-left-delay');

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const element = entry.target;
                    const delay = parseInt(element.getAttribute('data-delay')) || 0;
                    
                    // Apply animation class after a short delay
                    setTimeout(() => {
                        element.classList.add('in-view');
                        // Stop observing the element once it's visible
                        observer.unobserve(element); 
                    }, delay);
                }
            });
        }, {
            root: null, // viewport
            threshold: 0.2 // Trigger when 20% of the element is visible
        });

        // Start observing all animated elements
        animatedElements.forEach(element => {
            observer.observe(element);
        });

    } else {
        // Fallback for browsers that don't support Intersection Observer
        animatedElements.forEach(element => {
            element.classList.add('in-view');
        });
    }
});

console.log('AutoCare Garage System Loaded with Full Dynamic Effects');