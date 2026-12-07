
import cv2

# Load honey image
image = cv2.imread("honey.jpg")

# Check whether image loaded
if image is None:
    print("Image not found!")
else:
    print("Honey image loaded successfully!")

    # Display original image
    cv2.imshow("Original Honey Image", image)

    # Wait for key press
    cv2.waitKey(0)

    # Close window
    cv2.destroyAllWindows()