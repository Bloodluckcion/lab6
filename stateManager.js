// менеджер состояния приложения
class StateManager {
    constructor() {
        this.state = {
            theme: 'light',
            reviews: [],
            images: [],
            loading: false,
            errors: [],
            loadCount: 0,
            currentOperation: null
        };
        
        this.subscribers = [];
        this.init();
    }
    init() {
        // восстанавливаем состояние из localStorage
        const savedState = localStorage.getItem('appState');
        if (savedState) {
            try {
                const parsed = JSON.parse(savedState);
                this.state = { ...this.state, ...parsed };
                console.log('Состояние восстановлено:', this.state);
            } catch (error) {
                console.error('Ошибка восстановления состояния:', error);
            }
        }
    }
    // подписка на изменения состояния
    subscribe(callback) {
        this.subscribers.push(callback);
        return () => {
            this.subscribers = this.subscribers.filter(sub => sub !== callback);
        };
    }
    // уведомление подписчиков
    notify() {
        this.subscribers.forEach(callback => callback(this.state));
        
        // сохр. в localStorage(кроме временных данных)
        const stateToSave = {
            theme: this.state.theme,
            loadCount: this.state.loadCount
        };
        localStorage.setItem('appState', JSON.stringify(stateToSave));
    }
    // мутации состояния
    setState(newState) {
        this.state = { ...this.state, ...newState };
        this.notify();
    }
    // действия
    toggleTheme() {
        const newTheme = this.state.theme === 'light' ? 'dark' : 'light';
        this.setState({ 
            theme: newTheme 
        });
        document.documentElement.setAttribute('data-theme', newTheme);
    }

    setLoading(loading, operation = null) {
        this.setState({ 
            loading, 
            currentOperation: operation 
        });
    }

    addReview(review) {
        const reviews = [...this.state.reviews, {
            ...review,
            id: Date.now() + Math.random(),
            timestamp: new Date().toISOString()
        }];
        this.setState({ reviews });
    }

    setReviews(reviews) {
        this.setState({ reviews });
    }

    addImage(image) {
        const images = [...this.state.images, {
            ...image,
            id: Date.now() + Math.random(),
            timestamp: new Date().toISOString()
        }];
        this.setState({ images });
    }

    setImages(images) {
        this.setState({ images });
    }

    clearImages() {
        this.setState({ images: [] });
    }

    addError(error) {
        const errors = [...this.state.errors, {
            message: error.message || String(error),
            timestamp: new Date().toISOString(),
            type: error.type || 'unknown'
        }];
        this.setState({ 
            errors,
            loadCount: this.state.loadCount + 1
        });
    }

    clearErrors() {
        this.setState({ errors: [] });
    }

    incrementLoadCount() {
        this.setState({ 
            loadCount: this.state.loadCount + 1 
        });
    }
    // геттеры
    getState() {
        return { ...this.state };
    }

    getReviews() {
        return [...this.state.reviews];
    }

    getImages() {
        return [...this.state.images];
    }

    getErrors() {
        return [...this.state.errors];
    }
}

// глобал экземпляр менеджера состояния
const appState = new StateManager();