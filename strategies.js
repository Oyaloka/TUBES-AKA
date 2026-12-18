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

    function mergeSort(arr) {
      if (arr.length <= 1) return arr;

      const mid = Math.floor(arr.length / 2);
      const left = mergeSort(arr.slice(0, mid));
      const right = mergeSort(arr.slice(mid));

      const result = [];
      let i = 0, j = 0;

      while (i < left.length && j < right.length) {
        comparisons++;
        result.push(left[i].population <= right[j].population ? left[i++] : right[j++]);
      }

      return result.concat(left.slice(i), right.slice(j));
    }

    const sortedCities = mergeSort(cities.slice());
    return {
      sortedCities,
      executionTimeMs: performance.now() - startTime,
      comparisons,
    };
  }
}
