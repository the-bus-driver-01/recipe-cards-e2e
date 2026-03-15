class StorageService {
  constructor(storageKey = 'favorites') {
    this.storageKey = storageKey;
    this.listeners = [];
  }

  getAllFavorites() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error reading favorites from storage:', error);
      return [];
    }
  }

  addFavorite(item) {
    try {
      if (!item || !item.id) throw new Error('Item must have an id property');
      const favorites = this.getAllFavorites();
      if (favorites.some(fav => fav.id === item.id)) return false;
      const itemWithMetadata = { ...item, addedAt: new Date().toISOString() };
      favorites.push(itemWithMetadata);
      this._saveFavorites(favorites);
      this._notifyListeners('add', itemWithMetadata);
      return true;
    } catch (error) {
      console.error('Error adding favorite:', error);
      return false;
    }
  }

  removeFavorite(id) {
    try {
      const favorites = this.getAllFavorites();
      const filtered = favorites.filter(item => item.id !== id);
      if (filtered.length === favorites.length) return false;
      this._saveFavorites(filtered);
      this._notifyListeners('remove', { id });
      return true;
    } catch (error) {
      console.error('Error removing favorite:', error);
      return false;
    }
  }

  isFavorite(id) {
    return this.getAllFavorites().some(item => item.id === id);
  }

  getFavorite(id) {
    return this.getAllFavorites().find(item => item.id === id) || null;
  }

  clearAll() {
    try {
      this._saveFavorites([]);
      this._notifyListeners('clear', {});
      return true;
    } catch (error) {
      console.error('Error clearing favorites:', error);
      return false;
    }
  }

  getCount() {
    return this.getAllFavorites().length;
  }

  subscribe(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  export() {
    return JSON.stringify(this.getAllFavorites(), null, 2);
  }

  import(jsonData) {
    try {
      const data = JSON.parse(jsonData);
      if (Array.isArray(data)) {
        this._saveFavorites(data);
        this._notifyListeners('import', { count: data.length });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error importing favorites:', error);
      return false;
    }
  }

  _saveFavorites(favorites) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(favorites));
    } catch (error) {
      if (error.name === 'QuotaExceededError') console.error('LocalStorage quota exceeded');
      throw error;
    }
  }

  _notifyListeners(action, data) {
    this.listeners.forEach(callback => {
      try {
        callback({ action, data, timestamp: new Date().toISOString() });
      } catch (error) {
        console.error('Error in storage listener:', error);
      }
    });
  }
}
