import 'package:flutter/material.dart';



class ContainerDemo extends StatelessWidget {
  const ContainerDemo({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.all(28),
      child: Column(
        children: [
          Card(
            color: Colors.teal,
            child: Text('Good Morning'),
          )
        ]
      )
    );
  }
}
