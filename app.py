
import streamlit as st
import cv2
import numpy as np
import joblib
import pandas as pd

from skimage.feature import graycomatrix, graycoprops

# ---------------- PAGE CONFIGURATION ----------------

st.set_page_config(
    page_title="Honey Purity AI",
    page_icon="🍯",
    layout="wide"
)

# ---------------- LOAD MODEL ----------------

model = joblib.load("model/honey_model.pkl")

# ---------------- DARK THEME ----------------

st.markdown("""
<style>
.stApp {
    background-color: #101827;
    color: white;
}

h1, h2, h3, p, label {
    color: white !important;
}

div.stButton > button {
    background-color: #D99A35;
    color: black;
    border-radius: 8px;
    font-weight: bold;
    border: none;
    padding: 10px 25px;
}

div.stButton > button:hover {
    background-color: #F0B84F;
    color: black;
}
</style>
""", unsafe_allow_html=True)

# ---------------- APPLICATION HEADING ----------------

st.title("Honey Purity & Adulteration Assessment")

st.write(
    "AI-powered visual analysis of honey samples"
)

st.divider()

# ---------------- IMAGE UPLOAD ----------------

st.subheader("Upload Honey Sample")

uploaded_file = st.file_uploader(
    "Choose a honey image",
    type=["jpg", "jpeg", "png"]
)

if uploaded_file is not None:

    file_bytes = np.frombuffer(
        uploaded_file.getvalue(),
        np.uint8
    )

    image = cv2.imdecode(
        file_bytes,
        cv2.IMREAD_COLOR
    )

    if image is None:

        st.error("Unable to read this image.")

    else:

        st.image(
            cv2.cvtColor(image, cv2.COLOR_BGR2RGB),
            caption="Uploaded Honey Sample",
            width=400
        )

        st.success("Image uploaded successfully!")

        if st.button("Analyse Honey"):

            with st.spinner("Analysing honey sample..."):

                # ---------------- IMAGE PREPROCESSING ----------------

                image = cv2.resize(
                    image,
                    (256, 256)
                )

                # ---------------- COLOUR FEATURES ----------------

                hsv = cv2.cvtColor(
                    image,
                    cv2.COLOR_BGR2HSV
                )

                blue, green, red = np.mean(
                    image,
                    axis=(0, 1)
                )

                hue, saturation, brightness = np.mean(
                    hsv,
                    axis=(0, 1)
                )

                # ---------------- TEXTURE FEATURES ----------------

                gray = cv2.cvtColor(
                    image,
                    cv2.COLOR_BGR2GRAY
                )

                glcm = graycomatrix(
                    gray,
                    distances=[1],
                    angles=[0],
                    levels=256,
                    symmetric=True,
                    normed=True
                )

                contrast = graycoprops(
                    glcm, "contrast"
                )[0, 0]

                homogeneity = graycoprops(
                    glcm, "homogeneity"
                )[0, 0]

                energy = graycoprops(
                    glcm, "energy"
                )[0, 0]

                correlation = graycoprops(
                    glcm, "correlation"
                )[0, 0]

                # ---------------- MODEL INPUT ----------------

                feature_names = [
                    "blue", "green", "red",
                    "hue", "saturation", "brightness",
                    "contrast", "homogeneity",
                    "energy", "correlation"
                ]

                features = pd.DataFrame(
                    [[
                        blue, green, red,
                        hue, saturation, brightness,
                        contrast, homogeneity,
                        energy, correlation
                    ]],
                    columns=feature_names
                )

                # ---------------- ML PREDICTION ----------------

                prediction = model.predict(features)[0]

                prediction = np.clip(
                    prediction,
                    0,
                    50
                )

            # ---------------- RESULTS ----------------

            st.divider()

            st.subheader("Honey Analysis Results")

            st.metric(
                "Estimated Adulterant Percentage",
                f"{prediction:.2f}%"
            )

            if prediction <= 5:

                st.success(
                    "Low estimated adulteration"
                )

            elif prediction <= 20:

                st.warning(
                    "Moderate estimated adulteration"
                )

            else:

                st.error(
                    "High estimated adulteration"
                )

            # ---------------- EXTRACTED FEATURES ----------------

            st.divider()

            st.subheader("Extracted Image Features")

            col1, col2 = st.columns(2)

            with col1:

                st.write("**Colour Features**")

                st.write(f"Blue: {blue:.3f}")
                st.write(f"Green: {green:.3f}")
                st.write(f"Red: {red:.3f}")
                st.write(f"Hue: {hue:.3f}")
                st.write(f"Saturation: {saturation:.3f}")
                st.write(f"Brightness: {brightness:.3f}")

            with col2:

                st.write("**Texture Features**")

                st.write(f"Contrast: {contrast:.3f}")
                st.write(f"Homogeneity: {homogeneity:.3f}")
                st.write(f"Energy: {energy:.3f}")
                st.write(f"Correlation: {correlation:.3f}")

            # ---------------- VISUAL GRAPHS ----------------

            st.divider()

            st.subheader("Visual Feature Analysis")

            colour_data = pd.DataFrame({
                "Feature": ["Blue", "Green", "Red"],
                "Value": [blue, green, red]
            })

            st.write("**Colour Distribution**")

            st.bar_chart(
                colour_data.set_index("Feature")
            )

            texture_data = pd.DataFrame({
                "Feature": [
                    "Contrast",
                    "Homogeneity",
                    "Energy",
                    "Correlation"
                ],
                "Value": [
                    contrast,
                    homogeneity,
                    energy,
                    correlation
                ]
            })

            st.write("**Texture Analysis**")

            st.bar_chart(
                texture_data.set_index("Feature")
            )

            # ---------------- DISCLAIMER ----------------

            st.divider()

            st.caption(
                "Note: This is an experimental visual estimate, "
                "not a laboratory honey purity test."
            )

else:

    st.info(
        "Please upload a honey image to begin analysis."
    )
