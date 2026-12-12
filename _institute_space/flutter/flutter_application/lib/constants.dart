import 'package:flutter/material.dart';
import 'package:flutter_application/pages/contacts.dart';
import 'package:flutter_application/pages/container.dart';
import 'package:flutter_application/pages/courses.dart';
import 'package:flutter_application/pages/home.dart';
import 'package:flutter_application/pages/icons.dart';
import 'package:flutter_application/pages/settings.dart';
import 'package:flutter_application/types.dart';

const user = (
  name: 'Lenix',
  mail: 'contact@lenix.dev',
  icon: 'https://lenix.dev/icon.png',
);

const Map<String, PageData> routes = {
  'home': (label: 'Home', icon: Icons.home, child: Home()),
  'icons': (label: 'Icons', icon: Icons.info_outline, child: IconsDemo()),
  'container': (label: 'Container', icon: Icons.numbers, child: ContainerDemo()),
  'courses': (label: 'Courses', icon: Icons.menu_book_sharp, child: Courses()),
  'contacts': (label: 'Contacts', icon: Icons.contact_phone, child: Contacts()),
  'settings': (label: 'Settings', icon: Icons.settings, child: Settings()),
};
