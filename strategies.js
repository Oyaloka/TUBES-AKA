class InsertionSortStrategy {
  getName() {
    return "Insertion Sort";
  }

  sort(data) {
    let comparisons = 0;

    for (let i = 1; i < data.length; i++) {
      const current = data[i];
      let j = i - 1;

      while (j >= 0) {
        comparisons++;
        if (data[j].population > current.population) {
          data[j + 1] = data[j];
          j--;
        } else {
          break;
        }
      }

      data[j + 1] = current;
    }

    return comparisons;
  }
}

class MergeSortStrategy {
  getName() {
    return "Merge Sort";
  }

  sort(cities) {
    let comparisons = 0;
    const startTime = performance.now();

    function mergeSort(v) {
      if (v.length <= 1) {
        return v;
      }

      const m = Math.floor(v.length / 2);
      const a = mergeSort(v.slice(0, m));
      const b = mergeSort(v.slice(m));
      const r = [];

      let i = 0;
      let j = 0;

      while (i < a.length && j < b.length) {
        comparisons++;
        if (a[i].population <= b[j].population) {
          r.push(a[i]);
          i++;
        } else {
          r.push(b[j]);
          j++;
        }
      }

      while (i < a.length) {
        r.push(a[i]);
        i++;
      }

      while (j < b.length) {
        r.push(b[j]);
        j++;
      }

      return r;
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
    const dataCopy = cities.slice();

    const startTime = performance.now();
    const comparisons = this.strategy.sort(dataCopy);
    const endTime = performance.now();

    return {
      sortedCities: dataCopy,
      executionTimeMs: endTime - startTime,
      comparisons: comparisons,
    };
  }
}
