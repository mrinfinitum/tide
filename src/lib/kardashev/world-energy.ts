// World primary energy use by year, the input to humanity's Kardashev rating. A stored copy of a published dataset,
// with its source, edition and retrieval date: values are as published, rounded to 0.1 TWh, never estimated here.
// Traditional biomass (wood, dung, crop waste burned directly) is not included in the source, so the rating
// slightly understates total human energy use, by the source's own note.

export const WORLD_ENERGY_SOURCE={
  title:"Primary energy use (total energy supply), World",
  publisher:"Our World in Data",
  citation:"Energy Institute – Statistical Review of World Energy (2026); Smil (2017); U.S. Energy Information Administration (2026), with major processing by Our World in Data",
  url:"https://ourworldindata.org/grapher/primary-energy-cons?country=~OWID_WRL",
  license:"CC BY 4.0",
  /** When this edition was published (the dataset's lastUpdated); a year's value is not known before this date. */
  publishedAt:"2026-06-30",
  retrievedAt:"2026-12-26",
  /** When the next edition is expected, per the dataset. */
  nextUpdate:"2027-06-30",
  note:"Traditional biomass is not included. Years before 1965 come from Vaclav Smil's historical estimates.",
} as const;

/** [year, terawatt-hours of primary energy used in that year]. Every year from 1965; four earlier benchmarks. */
export const WORLD_ENERGY_TWH:readonly (readonly [number,number])[]=[
  [1800,97.0],[1850,569.0],[1900,5990.0],[1950,20472.0],[1965,41582.2],[1966,43837.5],[1967,45473.0],[1968,48208.9],[1969,51544.1],[1970,54920.6],[1971,57083.6],[1972,60252.6],[1973,63863.6],[1974,63990.7],[1975,64449.5],[1976,68065.6],[1977,70552.1],[1978,73202.5],[1979,75585.8],[1980,74853.2],[1981,74467.5],[1982,74034.9],[1983,75248.9],[1984,78716.2],[1985,80897.1],[1986,82756.0],[1987,85859.5],[1988,89101.1],[1989,90982.4],[1990,92013.3],[1991,92694.4],[1992,93291.9],[1993,93835.2],[1994,95089.0],[1995,96974.4],[1996,99857.1],[1997,100798.2],[1998,101386.0],[1999,103176.3],[2000,105981.4],[2001,107306.3],[2002,109732.8],[2003,113737.1],[2004,119386.8],[2005,123362.0],[2006,126974.5],[2007,130948.9],[2008,132169.7],[2009,129923.8],[2010,136245.2],[2011,139303.9],[2012,140985.7],[2013,143116.4],[2014,144408.3],[2015,145499.6],[2016,146893.4],[2017,149727.2],[2018,153618.1],[2019,154620.7],[2020,147985.3],[2021,155558.4],[2022,157938.8],[2023,160876.9],[2024,164494.1],[2025,166753.6],
];
