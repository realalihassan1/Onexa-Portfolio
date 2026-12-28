/** Space under the words of a small upright screen, for the controls: `--floor` in ProjectUniverse. Short screens leave out the row of numbers. */
export const floorOf = (height: number) => (height < 620 ? 62 : 112);
