
import cv2
import numpy as np
import pandas as pd
from pathlib import Path
from skimage.feature import graycomatrix, graycoprops

# Dataset location
dataset_folder = Path("honey-images-main")

# Read image information
inventory = pd.read_csv(dataset_folder / "image_inventory.csv")

# Select only analytical images
inventory = inventory[
    (inventory["included_in_analysis"] == True) &
    (inventory["image_type"] == "analytical")
]

records = []

for _, row in inventory.iterrows():

    image_path = dataset_folder / row["standard_filename"]

    image = cv2.imread(str(image_path))

    if image is None:
        print("Could not load:", image_path)
        continue

    image = cv2.resize(image, (256, 256))

    # Colour features
    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

    blue, green, red = np.mean(image, axis=(0, 1))
    hue, saturation, brightness = np.mean(hsv, axis=(0, 1))

    # Texture features
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    glcm = graycomatrix(
        gray,
        distances=[1],
        angles=[0],
        levels=256,
        symmetric=True,
        normed=True
    )

    contrast = graycoprops(glcm, "contrast")[0, 0]
    homogeneity = graycoprops(glcm, "homogeneity")[0, 0]
    energy = graycoprops(glcm, "energy")[0, 0]
    correlation = graycoprops(glcm, "correlation")[0, 0]

    records.append({
        "image_name": row["standard_filename"],
        "blue": blue,
        "green": green,
        "red": red,
        "hue": hue,
        "saturation": saturation,
        "brightness": brightness,
        "contrast": contrast,
        "homogeneity": homogeneity,
        "energy": energy,
        "correlation": correlation,
        "adulterant_percent": row["adulterant_percent"]
    })

# Save extracted features
df = pd.DataFrame(records)

df.to_csv("honey_features.csv", index=False)

print("Feature extraction completed!")
print("Total images processed:", len(df))
print("\nDataset preview:")
print(df.head())
