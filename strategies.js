class InsertionSortStrategy {
  getName() {
    return "Insertion Sort (Iteratif)";
  }

  sort(cities) {
    const data = cities.slice();
    let comparisons = 0;
    const startTime = performance.now();

    for (let i = 1; i < data.length; i++) {
      const key = data[i];
      let j = i - 1;

      while (j >= 0) {
        comparisons++;
        if (data[j].population < key.population) {
          data[j + 1] = data[j];
          j--;
        } else {
          break;
        }
      }

      data[j + 1] = key;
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
    return "Merge Sort (Rekursif)";
  }

  sort(cities) {
    let comparisons = 0;
    const startTime = performance.now();

    function merge(left, right) {
      const result = [];
      let i = 0;
      let j = 0;

      while (i < left.length && j < right.length) {
        comparisons++;
        if (left[i].population >= right[j].population) {
          result.push(left[i]);
          i += 1;
        } else {
          result.push(right[j]);
          j += 1;
        }
      }

      result.push(...left.slice(i));
      result.push(...right.slice(j));

      return result;
    }

    function mergeSort(arr) {
      if (arr.length <= 1) {
        return arr;
      }

      const mid = Math.floor(arr.length / 2);
      const left = mergeSort(arr.slice(0, mid));
      const right = mergeSort(arr.slice(mid));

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
