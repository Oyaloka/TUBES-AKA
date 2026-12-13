class InsertionSortStrategy {
  getName() {
    return "Insertion Sort";
  }

  sort(cities) {
    const data = cities.slice();
    let comparisons = 0;
    const startTime = performance.now();

    for (let i = 1; i < data.length; i++) {
      const current = data[i];
      let j = i - 1;

      while (j >= 0) {
        comparisons++;
        if (data[j].population < current.population) {
          data[j + 1] = data[j];
          j--;
        } else {
          break;
        }
      }

      data[j + 1] = current;
    }

    const endTime = performance.now();

    return {
      sortedCities: data,
      executionTimeMs: endTime - startTime,
      comparisons: comparisons,
    };
  }
}

class MergeSortStrategy {
  getName() {
    return "Merge Sort";
  }

  sort(cities) {
    let comparisons = 0;
    const startTime = performance.now();

    function merge(left, right) {
      const merged = [];
      let i = 0;
      let j = 0;

      while (i < left.length && j < right.length) {
        comparisons++;
        if (left[i].population >= right[j].population) {
          merged.push(left[i]);
          i++;
        } else {
          merged.push(right[j]);
          j++;
        }
      }

      merged.push(...left.slice(i));
      merged.push(...right.slice(j));

      return merged;
    }

    function mergeSort(items) {
      if (items.length <= 1) {
        return items;
      }

      const mid = Math.floor(items.length / 2);
      const left = mergeSort(items.slice(0, mid));
      const right = mergeSort(items.slice(mid));

      return merge(left, right);
    }

    const sortedCities = mergeSort(cities.slice());
    const endTime = performance.now();

    return {
      sortedCities: sortedCities,
      executionTimeMs: endTime - startTime,
      comparisons: comparisons,
    };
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
