
import cv2

# Check OpenCV version
print("OpenCV Version:", cv2.__version__)

# Create a blank image
image = 255 * __import__("numpy").ones((400, 600, 3), dtype="uint8")

# Display the image
cv2.imshow("My First Image", image)

# Wait until a key is pressed
cv2.waitKey(0)

# Close the image window
cv2.destroyAllWindows()
