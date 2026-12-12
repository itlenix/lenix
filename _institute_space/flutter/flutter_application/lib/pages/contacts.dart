import 'package:flutter/material.dart';

const contacts = [
  (
    name: 'Sara Benali',
    role: 'Mobile Developer'
  ),
  (
    name: 'Karrim Haddad',
    role: 'UI Designer'
  ),
  (
    name: 'Lina Messaoud',
    role: 'Project Chief'
  ),
];

class Contacts extends StatelessWidget {
  const Contacts({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 16, bottom: 16),
      child: Column(
        children: contacts.map((contact) => Card(
          child: ListTile(
            leading: CircleAvatar(child: Text(contact.name[0])),
            title: Text(contact.name),
            subtitle: Text(contact.role),
            trailing: Icon(Icons.chevron_right),
          ),
        )).toList(),
      )
    );
  }
}
