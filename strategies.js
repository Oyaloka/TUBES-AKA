class CitySortStrategy {
  getName() {
    throw new Error("Method getName() harus diimplementasikan.");
  }

  sort(_cities) {
    throw new Error("Method sort() harus diimplementasikan.");
  }
}

class InsertionSortStrategy extends CitySortStrategy {
  getName() {
    return "Insertion Sort (Iteratif)";
  }

  sort(cities) {
    const arr = cities.slice();
    let comparisons = 0;
    const startTime = performance.now();

    for (let i = 1; i < arr.length; i++) {
      const current = arr[i];
      let j = i - 1;

      while (j >= 0) {
        comparisons++;
        if (arr[j].population < current.population) {
          arr[j + 1] = arr[j];
          j--;
        } else {
          break;
        }
      }
      arr[j + 1] = current;
    }

    const endTime = performance.now();
    return {
      sortedCities: arr,
      executionTimeMs: endTime - startTime,
      comparisons,
    };
  }
}

class MergeSortStrategy extends CitySortStrategy {
  getName() {
    return "Merge Sort (Rekursif)";
  }

  sort(cities) {
    const arr = cities.slice();
    let comparisons = 0;
    const startTime = performance.now();

    const sorted = this.#mergeSortRecursive(arr, () => {
      comparisons++;
    });

    const endTime = performance.now();
    return {
      sortedCities: sorted,
      executionTimeMs: endTime - startTime,
      comparisons,
    };
  }

  #mergeSortRecursive(items, onCompare) {
    if (items.length <= 1) {
      return items;
    }

    const mid = Math.floor(items.length / 2);
    const left = this.#mergeSortRecursive(items.slice(0, mid), onCompare);
    const right = this.#mergeSortRecursive(items.slice(mid), onCompare);

    return this.#merge(left, right, onCompare);
  }

  #merge(left, right, onCompare) {
    const merged = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
      onCompare();
      if (left[i].population >= right[j].population) {
        merged.push(left[i]);
        i++;
      } else {
        merged.push(right[j]);
        j++;
      }
    }

    while (i < left.length) {
      merged.push(left[i]);
      i++;
    }

    while (j < right.length) {
      merged.push(right[j]);
      j++;
    }

    return merged;
  }
}

class CitySorter {
  constructor(strategy) {
    this.strategy = strategy;
  }

  setStrategy(strategy) {
    this.strategy = strategy;
  }

  executeSort(cities) {
    return this.strategy.sort(cities);
  }
}
