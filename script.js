// API Configuration
const API_KEY = "96d3af31"; // Your OMDb API key
const API_URL = `https://www.omdbapi.com/?apikey=${API_KEY}`;


// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const moviesGrid = document.getElementById('moviesGrid');
const loadingSpinner = document.getElementById('loadingSpinner');
const errorMessage = document.getElementById('errorMessage');
const movieModal = document.getElementById('movieModal');
const modalBody = document.getElementById('modalBody');
const closeBtn = document.querySelector('.close-btn');
const themeToggle = document.getElementById('themeToggle');

// State
let currentMovies = [];
let favorites = JSON.parse(localStorage.getItem('favorites')) || [];

// Initialize the app
function init() {
    // Event Listeners
    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    
    closeBtn.addEventListener('click', closeModal);
    movieModal.addEventListener('click', (e) => {
        if (e.target === movieModal) closeModal();
    });
    
    themeToggle.addEventListener('click', toggleTheme);
    
    // Set initial theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeButton(savedTheme);
    
    // Load favorites if any
    if (favorites.length > 0) {
        displayFavorites();
    }
    
    // Add example search on load
    searchInput.value = 'conjuring';
    setTimeout(() => performSearch(), 500);
}

// Perform movie search
async function performSearch() {
    const query = searchInput.value.trim();
    
    if (!query) {
        showError('Please enter a movie title to search');
        return;
    }
    
    showLoading();
    hideError();
    clearMoviesGrid();
    
    try {
        const response = await fetch(`${API_URL}&s=${encodeURIComponent(query)}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.Response === 'True') {
            currentMovies = data.Search;
            displayMovies(currentMovies);
        } else {
            showError(data.Error || 'No movies found. Please try a different search term.');
        }
    } catch (error) {
        console.error('Error fetching movies:', error);
        showError('Failed to fetch movies. Please check your connection and try again.');
    } finally {
        hideLoading();
    }
}

// Display movies in grid
function displayMovies(movies) {
    moviesGrid.innerHTML = '';
    
    movies.forEach(movie => {
        const movieCard = createMovieCard(movie);
        moviesGrid.appendChild(movieCard);
    });
}

// Display favorites
function displayFavorites() {
    if (favorites.length === 0) {
        moviesGrid.innerHTML = '<p class="no-favorites">No favorite movies yet. Search for movies and add them to your favorites!</p>';
        return;
    }
    
    // This would require fetching detailed info for each favorite
    // For simplicity, we'll just show a message
    moviesGrid.innerHTML = '<p class="favorites-message">Your favorite movies are saved in localStorage. Click on a movie to view details and toggle favorites.</p>';
}

// Create movie card element
function createMovieCard(movie) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    
    const isFavorite = favorites.some(fav => fav.imdbID === movie.imdbID);
    
    card.innerHTML = `
        <img src="${movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/300x450/2d3748/ffffff?text=No+Poster'}" 
             alt="${movie.Title}" 
             class="movie-poster"
             onerror="this.src='https://via.placeholder.com/300x450/2d3748/ffffff?text=Poster+Not+Found'">
        <div class="movie-info">
            <h3 class="movie-title">${movie.Title}</h3>
            <p class="movie-year">${movie.Year}</p>
            ${isFavorite ? '<i class="fas fa-heart favorite-indicator"></i>' : ''}
        </div>
    `;
    
    card.addEventListener('click', () => showMovieDetails(movie.imdbID));
    
    return card;
}

// Show movie details in modal
async function showMovieDetails(imdbID) {
    showLoading();
    
    try {
        const response = await fetch(`${API_URL}&i=${imdbID}&plot=full`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const movie = await response.json();
        
        if (movie.Response === 'True') {
            displayMovieDetails(movie);
        } else {
            throw new Error('Invalid movie data received');
        }
    } catch (error) {
        console.error('Error fetching movie details:', error);
        
        // Fallback: Try to find the movie in our current search results
        const movieFromList = currentMovies.find(m => m.imdbID === imdbID);
        if (movieFromList) {
            displayBasicMovieDetails(movieFromList);
        } else {
            showModalError('Failed to load movie details. The API might be temporarily unavailable.');
        }
    } finally {
        hideLoading();
    }
}

// Display movie details in modal (full details)
function displayMovieDetails(movie) {
    const isFavorite = favorites.some(fav => fav.imdbID === movie.imdbID);
    const favoriteText = isFavorite ? 'Remove from Favorites' : 'Add to Favorites';
    const favoriteClass = isFavorite ? 'favorited' : '';
    
    modalBody.innerHTML = `
        <div class="movie-detail-header">
            <img src="${movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/300x450/2d3748/ffffff?text=No+Poster'}" 
                 alt="${movie.Title}" 
                 class="movie-detail-poster"
                 onerror="this.src='https://via.placeholder.com/300x450/2d3748/ffffff?text=Poster+Not+Found'">
            <div class="movie-detail-info">
                <h2 class="movie-detail-title">${movie.Title}</h2>
                <div class="movie-detail-meta">
                    <span>${movie.Year}</span>
                    ${movie.Rated && movie.Rated !== 'N/A' ? `<span>${movie.Rated}</span>` : ''}
                    ${movie.Runtime && movie.Runtime !== 'N/A' ? `<span>${movie.Runtime}</span>` : ''}
                    ${movie.Genre && movie.Genre !== 'N/A' ? `<span>${movie.Genre}</span>` : ''}
                </div>
                <p class="movie-detail-plot">${movie.Plot && movie.Plot !== 'N/A' ? movie.Plot : 'Plot not available.'}</p>
                <div class="movie-detail-extra">
                    ${movie.Director && movie.Director !== 'N/A' ? `
                    <div class="detail-item">
                        <span class="detail-label">Director:</span>
                        <span>${movie.Director}</span>
                    </div>
                    ` : ''}
                    ${movie.Actors && movie.Actors !== 'N/A' ? `
                    <div class="detail-item">
                        <span class="detail-label">Actors:</span>
                        <span>${movie.Actors}</span>
                    </div>
                    ` : ''}
                    ${movie.imdbRating && movie.imdbRating !== 'N/A' ? `
                    <div class="detail-item">
                        <span class="detail-label">Rating:</span>
                        <span>${movie.imdbRating}/10</span>
                    </div>
                    ` : ''}
                    ${movie.BoxOffice && movie.BoxOffice !== 'N/A' ? `
                    <div class="detail-item">
                        <span class="detail-label">Box Office:</span>
                        <span>${movie.BoxOffice}</span>
                    </div>
                    ` : ''}
                </div>
                <button class="favorite-btn ${favoriteClass}" data-id="${movie.imdbID}">
                    <i class="${isFavorite ? 'fas' : 'far'} fa-heart"></i>
                    ${favoriteText}
                </button>
            </div>
        </div>
    `;
    
    // Add event listener to favorite button
    const favoriteBtn = modalBody.querySelector('.favorite-btn');
    favoriteBtn.addEventListener('click', () => toggleFavorite(movie));
    
    openModal();
}

// Display basic movie details (fallback when full details fail)
function displayBasicMovieDetails(movie) {
    const isFavorite = favorites.some(fav => fav.imdbID === movie.imdbID);
    const favoriteText = isFavorite ? 'Remove from Favorites' : 'Add to Favorites';
    const favoriteClass = isFavorite ? 'favorited' : '';
    
    modalBody.innerHTML = `
        <div class="movie-detail-header">
            <img src="${movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/300x450/2d3748/ffffff?text=No+Poster'}" 
                 alt="${movie.Title}" 
                 class="movie-detail-poster"
                 onerror="this.src='https://via.placeholder.com/300x450/2d3748/ffffff?text=Poster+Not+Found'">
            <div class="movie-detail-info">
                <h2 class="movie-detail-title">${movie.Title}</h2>
                <div class="movie-detail-meta">
                    <span>${movie.Year}</span>
                    <span>Type: ${movie.Type}</span>
                </div>
                <p class="movie-detail-plot">Detailed information is temporarily unavailable. This is a basic view with limited information.</p>
                <div class="movie-detail-extra">
                    <div class="detail-item">
                        <span class="detail-label">ID:</span>
                        <span>${movie.imdbID}</span>
                    </div>
                </div>
                <button class="favorite-btn ${favoriteClass}" data-id="${movie.imdbID}">
                    <i class="${isFavorite ? 'fas' : 'far'} fa-heart"></i>
                    ${favoriteText}
                </button>
            </div>
        </div>
    `;
    
    // Add event listener to favorite button
    const favoriteBtn = modalBody.querySelector('.favorite-btn');
    favoriteBtn.addEventListener('click', () => toggleFavorite(movie));
    
    openModal();
}

// Show error in modal
function showModalError(message) {
    modalBody.innerHTML = `
        <div class="error-modal">
            <i class="fas fa-exclamation-triangle"></i>
            <h3>Error Loading Movie Details</h3>
            <p>${message}</p>
            <button class="retry-btn" onclick="closeModal()">Close</button>
        </div>
    `;
    openModal();
}

// Toggle favorite status
function toggleFavorite(movie) {
    const index = favorites.findIndex(fav => fav.imdbID === movie.imdbID);
    
    if (index === -1) {
        // Add to favorites
        favorites.push({
            imdbID: movie.imdbID,
            Title: movie.Title,
            Year: movie.Year,
            Poster: movie.Poster
        });
    } else {
        // Remove from favorites
        favorites.splice(index, 1);
    }
    
    // Save to localStorage
    localStorage.setItem('favorites', JSON.stringify(favorites));
    
    // Update UI
    if (movie.Plot) {
        displayMovieDetails(movie); // Full details
    } else {
        displayBasicMovieDetails(movie); // Basic details
    }
    
    // Update movie cards if we're on favorites view
    if (moviesGrid.querySelector('.favorites-message')) {
        displayFavorites();
    }
    
    // Refresh the movie grid to update favorite indicators
    displayMovies(currentMovies);
}

// Open modal
function openModal() {
    movieModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

// Close modal
function closeModal() {
    movieModal.classList.add('hidden');
    document.body.style.overflow = 'auto';
}

// Toggle theme
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    updateThemeButton(newTheme);
}

// Update theme button text and icon
function updateThemeButton(theme) {
    const icon = themeToggle.querySelector('i');
    const text = themeToggle.querySelector('span');
    
    if (theme === 'dark') {
        icon.className = 'fas fa-moon';
        text.textContent = 'Dark Mode';
    } else {
        icon.className = 'fas fa-sun';
        text.textContent = 'Light Mode';
    }
}

// Show loading spinner
function showLoading() {
    loadingSpinner.classList.remove('hidden');
}

// Hide loading spinner
function hideLoading() {
    loadingSpinner.classList.add('hidden');
}

// Show error message
function showError(message) {
    errorMessage.querySelector('p').textContent = message;
    errorMessage.classList.remove('hidden');
}

// Hide error message
function hideError() {
    errorMessage.classList.add('hidden');
}

// Clear movies grid
function clearMoviesGrid() {
    moviesGrid.innerHTML = '';
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', init);