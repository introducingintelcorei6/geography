#!/bin/sh
# Скачивает исходные данные в текущую папку (запускать из tools/)
curl -L -o countries.json https://raw.githubusercontent.com/mledoze/countries/master/dist/countries.json
curl -L -o pop.csv https://raw.githubusercontent.com/datasets/population/main/data/population.csv
curl -L -o gdp.csv https://raw.githubusercontent.com/datasets/gdp/main/data/gdp.csv
curl -L -o hdi.csv https://raw.githubusercontent.com/datasets/human-development-index/main/data/hdi.csv
