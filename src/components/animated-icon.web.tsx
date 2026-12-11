import LottieView from "lottie-react-native";

export function AnimatedIcon() {
  return (
      <LottieView
        autoPlay
        loop={true} 
        source={require('@/assets/lottie/spark.json')}
      />
  );
}
