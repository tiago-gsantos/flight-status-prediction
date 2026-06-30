import pandas as pd
import numpy as np
from math import pi, sin, cos
from sklearn.base import BaseEstimator, TransformerMixin

pd.set_option('future.no_silent_downcasting', True)

class FeatureSelector(BaseEstimator, TransformerMixin):
    def __init__(self):
        self.required_cols = [
            # NUMERIC
            'CRSDepTime', 'CRSElapsedTime', 'Quarter', 'Month', 'DayofMonth', 'DayOfWeek',
            'Flight_Number_Operating_Airline', 'CRSArrTime',

            # SYMBOLIC
            'Origin', 'Dest', 'Marketing_Airline_Network', 'Operating_Airline', 'Tail_Number', 'OriginCityName',
            'OriginState', 'DestCityName', 'DestState', 'DepTimeBlk', 'ArrTimeBlk'

            # REMOVED FROM FEATURE SELECTION
            # 'Distance', 'DistanceGroup', 'Flight_Number_Marketing_Airline'
        ]

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        X = X.copy()

        missing = [c for c in self.required_cols if c not in X.columns]
        if missing:
            raise ValueError(f"Missing columns: {missing}")

        return X.drop(columns=[c for c in X.columns if c not in self.required_cols])



class CustomEncoder(BaseEstimator, TransformerMixin):
    def __init__(self, airport_df, state_df, tail_number_df):
        self.airport_df = airport_df
        self.state_df = state_df
        self.tail_number_df = tail_number_df
        self.final_column_order = [
            'CRSDepTime', 'CRSElapsedTime', 'Quarter', 'Month', 'Flight_Number_Operating_Airline',
            'CRSArrTime', 'Origin_elevation_ft', 'Origin_latitude',
            'Origin_longitude', 'Dest_elevation_ft', 'Dest_latitude', 'Dest_longitude',
            'OriginState_Population', 'OriginState_GDP_Per_Capita', 
            'DestState_Population', 'DestState_GDP_Per_Capita', 'Airline_Fleet_Size',
            'Marketing_Airline_Fleet_Size', 'Nr_Seats', 'Manufacturer', 
            'DepTimeBlk_sin', 'DepTimeBlk_cos', 'ArrTimeBlk_sin', 'ArrTimeBlk_cos',
            'DayofMonth_sin', 'DayofMonth_cos', 'DayOfWeek_sin', 'DayOfWeek_cos'
        ]

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        def merge_airport_data(df, var):
            df = df.merge(
                self.airport_df,
                left_on=var,
                right_on="iata_code",
                how="left"
            )

            df.rename(columns={
                "coordinates": f"{var}_coordinates",
                "elevation_ft": f"{var}_elevation_ft"
            }, inplace=True)

            df.drop(columns=["iata_code"], inplace=True)

            df[[f"{var}_latitude", f"{var}_longitude"]] = (
                df[f"{var}_coordinates"]
                .str.replace('"', '', regex=False)
                .str.split(",", expand=True)
            )
            df[f"{var}_latitude"] = pd.to_numeric(df[f"{var}_latitude"], errors="coerce")
            df[f"{var}_longitude"] = pd.to_numeric(df[f"{var}_longitude"], errors="coerce")

            df.drop(columns=[f"{var}_coordinates", var, f"{var}CityName"], inplace=True)

            return df

        def merge_state_data(df, var):    
            df[var] = df[var].astype(str).str.strip()

            df = df.merge(
                self.state_df,
                left_on=var,
                right_on="State",
                how="left"
            )

            df.rename(columns={
                "Population": f"{var}_Population",
                "GDP_Per_Capita": f"{var}_GDP_Per_Capita",
            }, inplace=True)
            
            df.drop(columns=["State", var], inplace=True)

            return df

        def merge_tail_number_data(df):
            def remove_n_prefix(val):
                if pd.isna(val): return val
                val = str(val).strip().upper()

                if val.startswith('N'):
                    return val[1:]
                return val

            df["Tail_Number"] = df["Tail_Number"].apply(remove_n_prefix)

            df = pd.merge(
                df,
                self.tail_number_df,
                on="Tail_Number",
                how="left"
            )

            df = df.drop(columns="Tail_Number")

            return df

        def encode_airline(df, var, tag):
            df[f'{tag}_Fleet_Size'] = df.groupby(var)['Tail_Number'].transform('nunique')
            
            df = df.drop(columns=var)

            return df

        def encode_cyclic_variables(df, vars_dict) -> None:
            for v, x_max in vars_dict.items():
                df[v + "_sin"] = df[v].apply(lambda x: round(sin(2 * pi * x / x_max), 3))
                df[v + "_cos"] = df[v].apply(lambda x: round(cos(2 * pi * x / x_max), 3))
            return

        X = X.copy()

        # MERGE AIRPORTS
        X = merge_airport_data(X, "Origin")
        X = merge_airport_data(X, "Dest")

        # MERGE STATE
        X = merge_state_data(X, "OriginState")
        X = merge_state_data(X, "DestState")

        # ENCODE AIRLINES
        X = encode_airline(X, "Operating_Airline", "Airline")
        X = encode_airline(X, "Marketing_Airline_Network", "Marketing_Airline")

        # MERGE TAIL NUMBER
        X = merge_tail_number_data(X)

        # ENCODE CYCLICAL VARIABLES
        time_block_mapping = {
            '0001-0559': 3, # the center
            '0600-0659': 6,
            '0700-0759': 7,
            '0800-0859': 8,
            '0900-0959': 9,
            '1000-1059': 10,
            '1100-1159': 11,
            '1200-1259': 12,
            '1300-1359': 13,
            '1400-1459': 14,
            '1500-1559': 15,
            '1600-1659': 16,
            '1700-1759': 17,
            '1800-1859': 18,
            '1900-1959': 19,
            '2000-2059': 20,
            '2100-2159': 21,
            '2200-2259': 22,
            '2300-2359': 23
        }

        time_block_encoding = {
            "DepTimeBlk": time_block_mapping,
            "ArrTimeBlk": time_block_mapping
        }

        X = X.replace(time_block_encoding, inplace=False)

        cyclical_vars_dict = {
            'DepTimeBlk': 23,
            'ArrTimeBlk': 23,
            'DayofMonth': 31,
            'DayOfWeek': 7
        }
        encode_cyclic_variables(X, cyclical_vars_dict)
        X = X.drop(columns=cyclical_vars_dict.keys())

        X = X.reindex(columns=self.final_column_order)

        # CONVERT TO NUMERIC
        X = X.apply(pd.to_numeric, errors='coerce').astype(float)
            
        return X