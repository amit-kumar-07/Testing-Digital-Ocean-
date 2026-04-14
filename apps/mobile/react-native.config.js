const path = require('path');

module.exports = {
  dependencies: {
    '@react-native-community/geolocation': {
      root: path.resolve(__dirname, '../../node_modules/@react-native-community/geolocation'),
    },
    'react-native-image-picker': {
      root: path.resolve(__dirname, '../../node_modules/react-native-image-picker'),
    },
    'react-native-linear-gradient': {
      root: path.resolve(__dirname, '../../node_modules/react-native-linear-gradient'),
    },
    'react-native-svg': {
      root: path.resolve(__dirname, '../../node_modules/react-native-svg'),
    },
  },
};
