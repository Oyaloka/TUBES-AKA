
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
    return cities.slice();
  }
}

class MergeSortStrategy extends CitySortStrategy {
  getName() {
    return "Merge Sort (Rekursif)";
  }

  sort(cities) {
   return cities.slice();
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
}class SortResult {
  constructor(sortedCities, executionTimeMs, comparisons, strategyName) {
    this.sortedCities = sortedCities;
    this.executionTimeMs = executionTimeMs;
    this.comparisons = comparisons;
    this.strategyName = strategyName;
  }
}

class CitySortStrategy {
  getName() {
    throw new Error("Method getName() harus diimplementasikan.");
  }

  sort(_cities) {
    throw new Error("Method sort(cities) harus diimplementasikan.");
  }
}
class InsertionSortStrategy extends CitySortStrategy {
  getName() {
    return "Insertion Sort (Iteratif)";
  }

  sort(cities) {
    const arr = cities.map((c) => ({ ...c }));
    let comparisons = 0;

    const start = performance.now();
    for (let i = 1; i < arr.length; i++) {
      const key = arr[i];
      let j = i - 1;

      while (j >= 0) {
        comparisons++;
        if (arr[j].population < key.population) {
          arr[j + 1] = arr[j];
          j--;
        } else {
          break;
        }
      }
      arr[j + 1] = key;
    }
    const end = performance.now();

    return new SortResult(arr, end - start, comparisons, this.getName());
  }
}
class MergeSortStrategy extends CitySortStrategy {
  getName() {
    return "Merge Sort (Rekursif)";
  }

  sort(cities) {
    const arr = cities.map((c) => ({ ...c }));
    const counter = { comparisons: 0 };

    const start = performance.now();
    const sorted = this._mergeSort(arr, counter);
    const end = performance.now();

    return new SortResult(sorted, end - start, counter.comparisons, this.getName());
  }

  _mergeSort(arr, counter) {
    if (arr.length <= 1) {
      return arr;
    }
    const mid = Math.floor(arr.length / 2);
    const left = this._mergeSort(arr.slice(0, mid), counter);
    const right = this._mergeSort(arr.slice(mid), counter);
    return this._merge(left, right, counter);
  }

  _merge(left, right, counter) {
    const result = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
      counter.comparisons++;
      if (left[i].population >= right[j].population) {
        result.push(left[i]);
        i++;
      } else {
        result.push(right[j]);
        j++;
      }
    }

    while (i < left.length) {
      result.push(left[i]);
      i++;
    }
    while (j < right.length) {
      result.push(right[j]);
      j++;
    }
    return result;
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
