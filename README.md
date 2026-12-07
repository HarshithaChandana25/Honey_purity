
# Honey Purity and Adulteration Assessment

## Project Description
An AI/ML-based application that analyses honey images and estimates possible adulteration using image processing and machine learning.

## Technologies Used
- Python
- OpenCV
- NumPy
- Pandas
- Scikit-image
- Scikit-learn
- Streamlit

## Main Features
1. Honey image upload.
2. Image preprocessing.
3. Colour feature extraction.
4. Texture feature extraction.
5. Adulteration percentage prediction.
6. Possible crystallization region detection.
7. Possible circular object detection.

## Dataset
The project uses a controlled honey image dataset containing samples with adulterant levels from 0% to 50%.

## How to Run

1. Activate the virtual environment:
   `venv\Scripts\activate`

2. Install dependencies:
   `pip install -r requirements.txt`

3. Run the application:
   `streamlit run app.py`

## Disclaimer
The prediction is an experimental visual estimate and is not a substitute for laboratory honey purity testing.
